package database

import "testing"

func TestParsePoolBounds(t *testing.T) {
	fromMap := func(m map[string]string) func(string) string {
		return func(k string) string { return m[k] }
	}

	t.Run("defaults", func(t *testing.T) {
		maxC, minC, err := parsePoolBounds(fromMap(nil))
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
		if maxC != 25 || minC != 2 {
			t.Fatalf("got (%d, %d), want (25, 2)", maxC, minC)
		}
	})

	t.Run("custom valid", func(t *testing.T) {
		maxC, minC, err := parsePoolBounds(fromMap(map[string]string{
			"DB_MAX_CONNS": "40",
			"DB_MIN_CONNS": "5",
		}))
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
		if maxC != 40 || minC != 5 {
			t.Fatalf("got (%d, %d), want (40, 5)", maxC, minC)
		}
	})

	t.Run("clamps default min when only max is 1", func(t *testing.T) {
		maxC, minC, err := parsePoolBounds(fromMap(map[string]string{
			"DB_MAX_CONNS": "1",
		}))
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
		if maxC != 1 || minC != 1 {
			t.Fatalf("got (%d, %d), want (1, 1)", maxC, minC)
		}
	})

	t.Run("allows zero min conns", func(t *testing.T) {
		maxC, minC, err := parsePoolBounds(fromMap(map[string]string{
			"DB_MIN_CONNS": "0",
		}))
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
		if maxC != 25 || minC != 0 {
			t.Fatalf("got (%d, %d), want (25, 0)", maxC, minC)
		}
	})

	invalid := []map[string]string{
		{"DB_MAX_CONNS": "0"},
		{"DB_MAX_CONNS": "-5"},
		{"DB_MAX_CONNS": "501"},
		{"DB_MAX_CONNS": "abc"},
		{"DB_MIN_CONNS": "-1"},
		{"DB_MIN_CONNS": "abc"},
		{"DB_MAX_CONNS": "10", "DB_MIN_CONNS": "11"},
	}
	for _, env := range invalid {
		if _, _, err := parsePoolBounds(fromMap(env)); err == nil {
			t.Errorf("expected error for %v", env)
		}
	}
}
