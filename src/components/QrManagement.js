import React, { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Button, Card, Input, QRCode, Select, Space, Table, Tag, Typography, message } from "antd";

const { Title, Text } = Typography;

const QrManagement = ({ userTokenData }) => {
  const apiBaseUrl = process.env.REACT_APP_API_BASE_URL;
  const defaultCustUrl = process.env.REACT_APP_CUST_URL || "http://localhost:8082";

  const isMultiOutletAdmin =
    userTokenData?.outlet_id === 0 || userTokenData?.outlet_id === 4;

  const [outlets, setOutlets] = useState([]);
  const [selectedOutletId, setSelectedOutletId] = useState(
    userTokenData?.outlet_id && userTokenData.outlet_id !== 0
      ? Number(userTokenData.outlet_id)
      : 4
  );
  const [qrEnabled, setQrEnabled] = useState(false);
  const [qrSlug, setQrSlug] = useState("");
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [custBaseUrl, setCustBaseUrl] = useState(
    () => localStorage.getItem("gaspol_cust_base_url") || defaultCustUrl
  );
  const [tableInput, setTableInput] = useState("");
  const [tables, setTables] = useState([]);

  const tableStorageKey = `gaspol_qr_tables_${selectedOutletId}`;

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(tableStorageKey) || "[]");
      setTables(Array.isArray(saved) && saved.length > 0 ? saved : ["1", "2", "3", "4", "5"]);
    } catch {
      setTables(["1", "2", "3", "4", "5"]);
    }
  }, [tableStorageKey]);

  const persistTables = (nextTables) => {
    setTables(nextTables);
    localStorage.setItem(tableStorageKey, JSON.stringify(nextTables));
  };

  useEffect(() => {
    if (!isMultiOutletAdmin) return;
    axios
      .get(`${apiBaseUrl}/outlet`)
      .then((res) => setOutlets(res.data?.data || []))
      .catch(() => {});
  }, [apiBaseUrl, isMultiOutletAdmin]);

  const fetchQrState = useCallback(async () => {
    if (!selectedOutletId) return;
    setLoading(true);
    try {
      const [outletRes, ordersRes] = await Promise.all([
        axios.get(`${apiBaseUrl}/outlet/${selectedOutletId}`),
        axios.get(`${apiBaseUrl}/qr-orders`, {
          params: { outlet_id: selectedOutletId, status: "PENDING" },
        }),
      ]);
      const outletData = outletRes.data?.data || {};
      setQrSlug(outletData.qr_slug || "");
      setQrEnabled(Boolean(ordersRes.data?.enabled ?? outletData.is_qr_order_enabled));
      setOrders(ordersRes.data?.data || []);
    } catch (err) {
      message.error(err.response?.data?.message || "Gagal memuat data Table & QR");
    } finally {
      setLoading(false);
    }
  }, [apiBaseUrl, selectedOutletId]);

  useEffect(() => {
    fetchQrState();
  }, [fetchQrState]);

  const handleAddTable = () => {
    const clean = tableInput.replace(/\D/g, "").trim();
    if (!clean) return;
    if (tables.includes(clean)) {
      message.warning(`Meja ${clean} sudah ada`);
      return;
    }
    persistTables([...tables, clean].sort((a, b) => Number(a) - Number(b)));
    setTableInput("");
  };

  const handleRemoveTable = (num) => {
    persistTables(tables.filter((t) => t !== num));
  };

  const handleCustUrlChange = (val) => {
    setCustBaseUrl(val);
    localStorage.setItem("gaspol_cust_base_url", val);
  };

  const buildTableUrl = (tableNo) => {
    const base = custBaseUrl.replace(/\/+$/, "");
    const identifier = qrSlug || selectedOutletId;
    return `${base}/menu/${identifier}?table=${encodeURIComponent(tableNo)}`;
  };

  const handleCopyLink = async (tableNo) => {
    const url = buildTableUrl(tableNo);
    try {
      await navigator.clipboard.writeText(url);
      message.success(`Link Meja ${tableNo} disalin`);
    } catch {
      message.info(url);
    }
  };

  const handlePrintTableQr = (tableNo) => {
    const url = buildTableUrl(tableNo);
    const w = window.open("", "_blank", "width=420,height=520");
    if (!w) return;
    const canvas = document.querySelector(`#qr-card-${tableNo} canvas`);
    const dataUrl = canvas ? canvas.toDataURL("image/png") : "";
    w.document.write(
      `<html><body style="font-family:sans-serif;text-align:center;padding:24px;">
        <h2>Meja ${tableNo}</h2>
        ${dataUrl ? `<img src="${dataUrl}" style="width:240px;height:240px;" />` : ""}
        <p style="font-size:12px;color:#555;word-break:break-all;">${url}</p>
        <script>window.onload=function(){window.print();}</script>
      </body></html>`
    );
    w.document.close();
  };

  const orderColumns = useMemo(
    () => [
      { title: "Kode", dataIndex: "order_code", key: "order_code" },
      { title: "Meja", dataIndex: "table_number", key: "table_number" },
      { title: "Pelanggan", dataIndex: "customer_name", key: "customer_name" },
      {
        title: "Total",
        dataIndex: "total",
        key: "total",
        render: (val) => `Rp ${Number(val || 0).toLocaleString("id-ID")}`,
      },
      {
        title: "Status",
        dataIndex: "status",
        key: "status",
        render: (s) => <Tag color={s === "PENDING" ? "orange" : "blue"}>{s}</Tag>,
      },
    ],
    []
  );

  return (
    <div style={{ padding: 20 }}>
      <div className="page-heading" style={{ marginBottom: 16 }}>
        <Title level={3} style={{ margin: 0 }}>
          Table &amp; QR Management
        </Title>
        <Text type="secondary">
          Kelola nomor meja dan QR Self-Order pelanggan. Aktifkan/nonaktifkan QR per outlet melalui
          menu Outlet.
        </Text>
      </div>

      <Card style={{ marginBottom: 16 }}>
        <Space wrap size="middle" style={{ width: "100%", justifyContent: "space-between" }}>
          <Space wrap>
            {isMultiOutletAdmin && outlets.length > 0 && (
              <Select
                style={{ width: 220 }}
                value={selectedOutletId}
                onChange={(v) => setSelectedOutletId(Number(v))}
                options={outlets.map((o) => ({ value: o.id, label: `${o.id} - ${o.name}` }))}
              />
            )}
            <Tag color={qrEnabled ? "green" : "red"}>
              QR Self-Order: {qrEnabled ? "AKTIF" : "NONAKTIF"}
            </Tag>
            {qrSlug && <Tag>Slug: {qrSlug}</Tag>}
          </Space>
          <Space>
            <Input
              style={{ width: 260 }}
              value={custBaseUrl}
              onChange={(e) => handleCustUrlChange(e.target.value)}
              placeholder="URL gaspol-cust-react"
            />
            <Button onClick={fetchQrState} loading={loading}>
              Refresh
            </Button>
          </Space>
        </Space>
      </Card>

      <Card title="Daftar Meja & QR Code" style={{ marginBottom: 16 }}>
        <Space style={{ marginBottom: 16 }} wrap>
          <Input
            style={{ width: 180 }}
            value={tableInput}
            onChange={(e) => setTableInput(e.target.value.replace(/\D/g, ""))}
            placeholder="Nomor meja (angka)"
            onPressEnter={handleAddTable}
          />
          <Button type="primary" onClick={handleAddTable}>
            Tambah Meja
          </Button>
        </Space>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
            gap: 16,
          }}
        >
          {tables.map((tableNo) => {
            const url = buildTableUrl(tableNo);
            return (
              <Card
                key={tableNo}
                id={`qr-card-${tableNo}`}
                size="small"
                title={`Meja ${tableNo}`}
                extra={
                  <Button type="link" danger size="small" onClick={() => handleRemoveTable(tableNo)}>
                    Hapus
                  </Button>
                }
              >
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
                  <QRCode value={url} size={150} />
                  <Text type="secondary" style={{ fontSize: 11, textAlign: "center" }} ellipsis>
                    {url}
                  </Text>
                  <Space>
                    <Button size="small" onClick={() => handleCopyLink(tableNo)}>
                      Copy Link
                    </Button>
                    <Button size="small" type="primary" onClick={() => handlePrintTableQr(tableNo)}>
                      Print QR
                    </Button>
                  </Space>
                </div>
              </Card>
            );
          })}
        </div>
      </Card>

      <Card title={`Order QR Masuk (${orders.length})`}>
        <Table
          rowKey="id"
          columns={orderColumns}
          dataSource={orders}
          loading={loading}
          pagination={{ pageSize: 5 }}
        />
      </Card>
    </div>
  );
};

export default QrManagement;
