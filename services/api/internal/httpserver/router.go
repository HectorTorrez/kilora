// Package httpserver expone el router HTTP del API.
package httpserver

import (
	"log/slog"
	"net/http"
	"net/netip"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/jackc/pgx/v5/pgxpool"
	"kilora/api/internal/assistant"
	"kilora/api/internal/auth"
	"kilora/api/internal/database/sqlc"
	"kilora/api/internal/notifications"
)

type Deps struct {
	WhatsApp       notifications.Config
	Logger         *slog.Logger
	DB             *pgxpool.Pool
	WebOrigin      string
	Mailer         auth.Mailer
	SecureCookies  bool
	TrustedProxies []netip.Prefix
	DemoMode       bool
	// AI activa el asistente; nil lo deja desactivado.
	AI *assistant.OpenAI
}

type server struct {
	whatsapp notifications.Config
	db       *pgxpool.Pool
	logger   *slog.Logger
	origin   string
	secure   bool
	mailer   auth.Mailer
	limiter  limiter
	demoMode bool
	// router es el propio router: el asistente lo usa para consultar el API como el usuario.
	router    http.Handler
	assistant *assistant.Agent
	// ai genera borradores (cotizaciones, recibos, resúmenes); nil la desactiva.
	ai *assistant.OpenAI
}

func NewRouter(d Deps) http.Handler {
	if d.Logger == nil {
		d.Logger = slog.Default()
	}
	if d.Mailer == nil {
		d.Mailer = auth.LogMailer{Logger: d.Logger}
	}
	s := &server{whatsapp: d.WhatsApp, db: d.DB, logger: d.Logger, origin: d.WebOrigin, secure: d.SecureCookies, mailer: d.Mailer, demoMode: d.DemoMode, limiter: limiter{attempts: make(map[string][]time.Time)}}
	if d.AI != nil {
		s.ai = d.AI
		s.assistant = &assistant.Agent{Client: d.AI, Knowledge: &assistant.Knowledge{Queries: sqlc.New(d.DB), Client: d.AI}}
	}
	r := chi.NewRouter()
	s.router = r

	r.Use(middleware.RequestID)
	r.Use(trustedClientIP(d.TrustedProxies))
	r.Use(middleware.Recoverer)
	r.Use(middleware.Compress(5))
	r.Use(requestLogger(d.Logger))
	r.Use(timeouts(30*time.Second, map[string]time.Duration{assistantChatPath: assistantTimeout}, aiPaths, aiTimeout))
	r.Use(cors(d.WebOrigin))
	r.Use(security(d.WebOrigin))

	r.Get("/healthz", health(d.DB))

	r.Route("/api/v1", func(r chi.Router) {
		r.Use(s.loadSession)
		r.Get("/public/demo", s.handle(s.publicDemo))
		r.Post("/auth/demo", s.handle(s.demoLogin))
		r.Get("/public/quotes/{token}", s.handle(s.publicQuote))
		r.Get("/public/invitations/{token}", s.handle(s.publicInvitation))
		r.Get("/public/mechanic-shares/{token}", s.handle(s.publicMechanicShare))
		r.Get("/public/reports/{token}", s.handle(s.publicReport))
		r.Get("/public/order-tracking/{token}", s.handle(s.publicOrderTracking))
		r.Get("/public/order-tracking/{token}/intake/photos/{photoID}", s.handle(s.publicOrderTrackingIntakePhoto))
		r.Post("/auth/register", s.handle(s.register))
		r.Post("/auth/login", s.handle(s.login))
		r.Post("/auth/logout", s.handle(s.logout))
		r.Post("/auth/verify-email", s.handle(s.verify))
		r.Post("/auth/resend-verification", s.handle(s.resendVerification))
		r.Post("/auth/forgot-password", s.handle(s.forgot))
		r.Post("/auth/reset-password", s.handle(s.reset))
		r.Group(func(r chi.Router) {
			r.Use(requireUser)
			r.Get("/auth/me", s.handle(s.me))
			r.Patch("/auth/me", s.handle(s.updateProfile))
			r.Patch("/auth/me/email-preferences", s.handle(s.updateEmailPreferences))
			r.Post("/auth/change-password", s.handle(s.changePassword))
			r.Delete("/auth/me", s.handle(s.deleteAccount))
			r.Post("/invitations/{token}/accept", s.handle(s.acceptInvitation))
			r.Post("/workshops", s.handle(s.createWorkshop))
			r.Post("/assistant/chat", s.handle(s.assistantChat))
			r.Post("/me/events", s.handle(s.createProductEvent))
			r.Get("/me/vehicles", s.handle(s.listOwnerVehicles))
			r.Post("/me/vehicles", s.handle(s.createOwnerVehicle))
			r.Get("/me/vehicles/{vehicleID}", s.handle(s.getOwnerVehicle))
			r.Put("/me/vehicles/{vehicleID}", s.handle(s.updateOwnerVehicle))
			r.Delete("/me/vehicles/{vehicleID}", s.handle(s.deleteOwnerVehicle))
			r.Post("/me/vehicles/{vehicleID}/history", s.handle(s.manualHistory))
			r.Post("/me/vehicles/{vehicleID}/corrections", s.handle(s.ownerCorrection))
			r.Post("/me/vehicles/{vehicleID}/odometer", s.handle(s.addOdometer))
			r.Put("/me/vehicles/{vehicleID}/body-type", s.handle(s.setOwnerBodyType))
			r.Get("/me/vehicles/{vehicleID}/maintenance", s.handle(s.getOwnerMaintenance))
			r.Patch("/me/vehicles/{vehicleID}/maintenance", s.handle(s.setOwnerMaintenanceEmail))
			r.Put("/me/vehicles/{vehicleID}/maintenance/intervals/{category}", s.handle(s.setOwnerMaintenanceInterval))
			r.Delete("/me/vehicles/{vehicleID}/maintenance/intervals/{category}", s.handle(s.setOwnerMaintenanceInterval))
			r.Get("/me/vehicles/{vehicleID}/history", s.handle(s.ownerHistory))
			r.Get("/me/vehicles/{vehicleID}/history/{recordID}/receipt", s.handle(s.downloadOwnerReceipt))
			r.Post("/me/vehicles/{vehicleID}/ai/receipt", s.handle(s.readReceipt))
			r.Post("/me/vehicles/{vehicleID}/history/{recordID}/ai/explain", s.handle(s.explainRecord))
			r.Get("/me/vehicles/{vehicleID}/mechanic-share", s.handle(s.getMechanicShare))
			r.Post("/me/vehicles/{vehicleID}/mechanic-share", s.handle(s.createMechanicShare))
			r.Delete("/me/vehicles/{vehicleID}/mechanic-share", s.handle(s.revokeMechanicShare))
			r.Get("/me/vehicles/{vehicleID}/report", s.handle(s.getReportStatus))
			r.Post("/me/vehicles/{vehicleID}/report", s.handle(s.createReport))
			r.Delete("/me/vehicles/{vehicleID}/report", s.handle(s.revokeReport))
			r.Route("/workshops/{workshopID}", func(r chi.Router) {
				r.Use(s.requireWorkshop)
				r.Get("/whatsapp-notifications/config", s.inWorkshop(s.whatsAppConfig))
				r.Post("/whatsapp-notifications", s.inWorkshop(s.sendWhatsApp))
				r.Get("/whatsapp-notifications/{notificationID}", s.inWorkshop(s.getWhatsAppNotification))
				r.Get("/", s.inWorkshop(s.getWorkshop))
				r.Patch("/", s.inWorkshop(s.updateWorkshop))
				r.Post("/work-orders", s.inWorkshop(s.createOrder))
				r.Get("/work-orders", s.inWorkshop(s.listOrders))
				r.Get("/work-orders/page", s.inWorkshop(s.listOrdersPage))
				r.Get("/work-orders/{orderID}", s.inWorkshop(s.getOrder))
				r.Patch("/work-orders/{orderID}", s.inWorkshop(s.editOrder))
				r.Patch("/work-orders/{orderID}/status", s.inWorkshop(s.changeStatus))
				r.Get("/work-orders/{orderID}/tracking", s.inWorkshop(s.getOrderTracking))
				r.Put("/work-orders/{orderID}/tracking", s.inWorkshop(s.updateOrderTracking))
				r.Post("/work-orders/{orderID}/tracking/share", s.inWorkshop(s.shareOrderTracking))
				r.Delete("/work-orders/{orderID}/tracking/share", s.inWorkshop(s.revokeOrderTracking))
				r.Get("/work-orders/{orderID}/intake", s.inWorkshop(s.getOrderIntake))
				r.Post("/work-orders/{orderID}/intake", s.inWorkshop(s.createOrderIntake))
				r.Get("/work-orders/{orderID}/intake/photos/{photoID}", s.inWorkshop(s.downloadWorkshopIntakePhoto))
				r.Get("/quote-templates", s.inWorkshop(s.listQuoteTemplates))
				r.Post("/quote-templates", s.inWorkshop(s.createQuoteTemplate))
				r.Put("/quote-templates/{templateID}", s.inWorkshop(s.updateQuoteTemplate))
				r.Delete("/quote-templates/{templateID}", s.inWorkshop(s.deleteQuoteTemplate))
				r.Put("/work-orders/{orderID}/quote", s.inWorkshop(s.saveQuote))
				r.Get("/work-orders/{orderID}/quote", s.inWorkshop(s.getQuote))
				r.Post("/work-orders/{orderID}/quote/share", s.inWorkshop(s.shareQuote))
				r.Patch("/work-orders/{orderID}/quote/outcome", s.inWorkshop(s.quoteOutcome))
				r.Post("/work-orders/{orderID}/quote/ai/message", s.inWorkshop(s.orderQuoteMessage))
				r.Post("/quotes", s.inWorkshop(s.createCounterQuote))
				r.Get("/quotes", s.inWorkshop(s.listCounterQuotes))
				r.Get("/quotes/{quoteID}", s.inWorkshop(s.getCounterQuote))
				r.Put("/quotes/{quoteID}", s.inWorkshop(s.updateCounterQuote))
				r.Patch("/quotes/{quoteID}/outcome", s.inWorkshop(s.counterQuoteOutcome))
				r.Post("/quotes/{quoteID}/share", s.inWorkshop(s.shareCounterQuote))
				r.Post("/quotes/{quoteID}/ai/message", s.inWorkshop(s.counterQuoteMessage))
				r.Post("/quotes/{quoteID}/convert", s.inWorkshop(s.convertCounterQuote))
				r.Post("/work-orders/{orderID}/jobs", s.inWorkshop(s.createJob))
				r.Delete("/work-orders/{orderID}/jobs/{jobID}", s.inWorkshop(s.deleteJob))
				r.Post("/work-orders/{orderID}/jobs/{jobID}/parts", s.inWorkshop(s.createPart))
				r.Delete("/work-orders/{orderID}/jobs/{jobID}/parts/{partID}", s.inWorkshop(s.deletePart))
				r.Get("/vehicles", s.inWorkshop(s.listVehicles))
				r.Get("/vehicles/page", s.inWorkshop(s.listVehiclesPage))
				r.Post("/vehicles", s.inWorkshop(s.createVehicle))
				r.Get("/vehicles/{vehicleID}", s.inWorkshop(s.getVehicle))
				r.Put("/vehicles/{vehicleID}/customer", s.inWorkshop(s.setVehicleCustomer))
				r.Get("/customers/page", s.inWorkshop(s.listCustomersPage))
				r.Post("/customers", s.inWorkshop(s.createCustomer))
				r.Get("/customers/{customerID}", s.inWorkshop(s.getCustomer))
				r.Patch("/customers/{customerID}", s.inWorkshop(s.updateCustomer))
				r.Post("/vehicles/{vehicleID}/invitations", s.inWorkshop(s.createInvitation))
				r.Get("/vehicles/{vehicleID}/invitations", s.inWorkshop(s.listInvitations))
				r.Get("/vehicles/{vehicleID}/history", s.inWorkshop(s.workshopHistory))
				r.Get("/vehicles/{vehicleID}/recommendations", s.inWorkshop(s.listVehicleRecommendations))
				r.Post("/vehicles/{vehicleID}/recommendations", s.inWorkshop(s.createRecommendation))
				r.Post("/vehicles/{vehicleID}/recommendations/suggest", s.inWorkshop(s.suggestRecommendations))
				r.Get("/recommendations", s.inWorkshop(s.listWorkshopRecommendations))
				r.Patch("/recommendations/{recommendationID}", s.inWorkshop(s.resolveRecommendation))
				r.Get("/members", s.inWorkshop(s.listMembers))
				r.Post("/members", s.inWorkshop(s.addMember))
				r.Delete("/members/{membershipID}", s.inWorkshop(s.removeMember))
				r.Get("/audit", s.inWorkshop(s.listAudit))
				r.Get("/audit/page", s.inWorkshop(s.listAuditPage))
				r.Post("/ai/quote-draft", s.inWorkshop(s.quoteDraft))
				r.Post("/ai/dashboard-read", s.inWorkshop(s.readDashboard))
			})
		})
		r.Get("/", func(w http.ResponseWriter, _ *http.Request) {
			writeJSON(w, http.StatusOK, map[string]string{"service": "kilora", "version": "v1"})
		})
	})

	return r
}
