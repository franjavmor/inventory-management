"""Tests for the /api/reports endpoints, including global-filter support."""


class TestQuarterlyReports:
    def test_returns_quarters_with_expected_fields(self, client):
        response = client.get("/api/reports/quarterly")
        assert response.status_code == 200
        data = response.json()
        assert len(data) > 0
        for q in data:
            for field in ("quarter", "total_orders", "total_revenue", "avg_order_value", "fulfillment_rate"):
                assert field in q
        assert [q["quarter"] for q in data] == sorted(q["quarter"] for q in data)

    def test_month_filter_limits_to_one_quarter(self, client):
        full = client.get("/api/reports/quarterly").json()
        response = client.get("/api/reports/quarterly", params={"month": "2025-01"})
        assert response.status_code == 200
        data = response.json()
        assert [q["quarter"] for q in data] == ["Q1-2025"]
        q1_full = next(q for q in full if q["quarter"] == "Q1-2025")
        assert data[0]["total_orders"] <= q1_full["total_orders"]

    def test_status_filter_applies(self, client):
        data = client.get("/api/reports/quarterly", params={"status": "Delivered"}).json()
        assert all(q["fulfillment_rate"] == 100.0 for q in data)

    def test_all_means_no_filter(self, client):
        assert client.get("/api/reports/quarterly", params={"warehouse": "all", "category": "all", "status": "all", "month": "all"}).json() == client.get("/api/reports/quarterly").json()


class TestMonthlyTrends:
    def test_returns_sorted_months(self, client):
        data = client.get("/api/reports/monthly-trends").json()
        assert len(data) > 0
        months = [m["month"] for m in data]
        assert months == sorted(months)

    def test_month_filter(self, client):
        data = client.get("/api/reports/monthly-trends", params={"month": "2025-01"}).json()
        assert all(m["month"] == "2025-01" for m in data)

    def test_filters_match_orders_endpoint(self, client):
        params = {"status": "Delivered"}
        orders = client.get("/api/orders", params=params).json()
        trends = client.get("/api/reports/monthly-trends", params=params).json()
        assert sum(m["order_count"] for m in trends) == len(orders)

    def test_unmatched_filter_returns_empty(self, client):
        assert client.get("/api/reports/monthly-trends", params={"warehouse": "Nope"}).json() == []
        assert client.get("/api/reports/quarterly", params={"warehouse": "Nope"}).json() == []
