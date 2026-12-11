package httpserver

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"net/http/cookiejar"
	"net/http/httptest"
	"os"
	"strings"
	"testing"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
	"kilora/api/internal/auth"
	"kilora/api/internal/database/sqlc"
	"kilora/api/internal/notifications"
)

const testOrigin = "http://localhost:3300"

var sharedTestDB *pgxpool.Pool

func TestMain(m *testing.M) {
	auth.UseFastHashForTesting()
	if url := os.Getenv("TEST_DATABASE_URL"); url != "" {
		pool, err := pgxpool.New(context.Background(), url)
		if err != nil {
			fmt.Fprintln(os.Stderr, err)
			os.Exit(1)
		}
		sharedTestDB = pool
	}
	code := m.Run()
	if sharedTestDB != nil {
		sharedTestDB.Close()
	}
	os.Exit(code)
}

type testAPI struct {
	t    *testing.T
	db   *pgxpool.Pool
	q    *sqlc.Queries
	srv  *httptest.Server
	mail *fakeMailer
}

func newTestAPI(t *testing.T) *testAPI { return newTestAPIWithWhatsApp(t, notifications.Config{}) }

func newTestAPIWithWhatsApp(t *testing.T, whatsapp notifications.Config) *testAPI {
	t.Helper()
	if sharedTestDB == nil {
		t.Skip("TEST_DATABASE_URL no definida")
	}
	mail := &fakeMailer{}
	srv := httptest.NewServer(NewRouter(Deps{WhatsApp: whatsapp, DB: sharedTestDB, Logger: slog.New(slog.NewTextHandler(io.Discard, nil)), WebOrigin: testOrigin, Mailer: mail}))
	t.Cleanup(srv.Close)
	return &testAPI{t: t, db: sharedTestDB, q: sqlc.New(sharedTestDB), srv: srv, mail: mail}
}

func (a *testAPI) client() *http.Client {
	jar, _ := cookiejar.New(nil)
	return &http.Client{Jar: jar}
}

func (a *testAPI) req(c *http.Client, method, path, body string, want int) any {
	a.t.Helper()
	r, _ := http.NewRequest(method, a.srv.URL+path, strings.NewReader(body))
	r.Header.Set("Origin", testOrigin)
	if body != "" {
		r.Header.Set("Content-Type", "application/json")
	}
	resp, err := c.Do(r)
	if err != nil {
		a.t.Fatal(err)
	}
	defer resp.Body.Close()
	data, _ := io.ReadAll(resp.Body)
	if resp.StatusCode != want {
		a.t.Fatalf("%s %s: %d, esperaba %d: %s", method, path, resp.StatusCode, want, data)
	}
	var v any
	if len(data) > 0 {
		_ = json.Unmarshal(data, &v)
	}
	return v
}

func (a *testAPI) raw(c *http.Client, method, path, body string, want int) []byte {
	a.t.Helper()
	data, err := json.Marshal(a.req(c, method, path, body, want))
	if err != nil {
		a.t.Fatal(err)
	}
	return data
}

func (a *testAPI) obj(c *http.Client, method, path, body string, want int) map[string]any {
	a.t.Helper()
	v, _ := a.req(c, method, path, body, want).(map[string]any)
	return v
}

func (a *testAPI) register(c *http.Client) (uuid.UUID, string) {
	a.t.Helper()
	email := uuid.NewString() + "@example.com"
	reg := a.obj(c, "POST", "/api/v1/auth/register", fmt.Sprintf(`{"email":%q,"password":"password123","full_name":"Prueba"}`, email), 201)
	a.confirmAndLogin(c, email)
	return uuid.MustParse(reg["user"].(map[string]any)["id"].(string)), email
}

// workshop registers a new admin with one workshop and returns the workshop's API path and branch.
func (a *testAPI) workshop(c *http.Client) (path string, id, branch uuid.UUID, user uuid.UUID) {
	a.t.Helper()
	user, _ = a.register(c)
	work := a.obj(c, "POST", "/api/v1/workshops", `{"name":"Taller","branch_name":"Principal"}`, 201)
	id = uuid.MustParse(work["id"].(string))
	return "/api/v1/workshops/" + id.String(), id, uuid.MustParse(work["branch_id"].(string)), user
}

func (a *testAPI) branch(workshop uuid.UUID) uuid.UUID {
	a.t.Helper()
	b, err := a.q.CreateBranch(context.Background(), sqlc.CreateBranchParams{WorkshopID: workshop, Name: uuid.NewString()})
	if err != nil {
		a.t.Fatal(err)
	}
	return b.ID
}

func (a *testAPI) member(c *http.Client, workshop, branch uuid.UUID, role sqlc.MembershipRole) {
	a.t.Helper()
	user, _ := a.register(c)
	if _, err := a.q.CreateMembership(context.Background(), sqlc.CreateMembershipParams{UserID: user, WorkshopID: workshop, BranchID: branch, Role: role}); err != nil {
		a.t.Fatal(err)
	}
}

func mustUser(t *testing.T, a *testAPI, c *http.Client) uuid.UUID {
	t.Helper()
	me := a.obj(c, "GET", "/api/v1/auth/me", "", 200)
	return uuid.MustParse(me["user"].(map[string]any)["id"].(string))
}

func (a *testAPI) verificationToken() string {
	a.t.Helper()
	a.mail.mu.Lock()
	defer a.mail.mu.Unlock()
	body := a.mail.bodies[len(a.mail.bodies)-1]
	_, token, ok := strings.Cut(body, "token=")
	if !ok {
		a.t.Fatal("verification email has no token")
	}
	return token
}

func (a *testAPI) confirmAndLogin(c *http.Client, email string) {
	a.t.Helper()
	a.req(c, "POST", "/api/v1/auth/verify-email", fmt.Sprintf(`{"token":%q}`, a.verificationToken()), 204)
	a.req(c, "POST", "/api/v1/auth/login", fmt.Sprintf(`{"email":%q,"password":"password123"}`, email), 204)
}
