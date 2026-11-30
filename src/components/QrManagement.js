import React, { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Alert, Button, Card, Descriptions, Divider, Input, Modal, QRCode, Select, Space, Table, Tag, Typography, message } from "antd";
import QrPrintModal from "./QrPrintModal";

const { Title, Text } = Typography;

const QrManagement = ({ userTokenData }) => {
  const apiBaseUrl = process.env.REACT_APP_API_BASE_URL;
  const custBaseUrl = process.env.REACT_APP_CUST_URL || "http://localhost:8082";
  const outletId = Number(userTokenData?.outlet_id || 0);

  const [outletName, setOutletName] = useState("");
  const [qrEnabled, setQrEnabled] = useState(false);
  const [qrSlug, setQrSlug] = useState("");
  const [orders, setOrders] = useState([]);
  const [orderStatusFilter, setOrderStatusFilter] = useState("PENDING");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [savingTable, setSavingTable] = useState(false);
  const [tableInput, setTableInput] = useState("");
  const [tables, setTables] = useState([]);
  const [menus, setMenus] = useState([]);
  const [heroMenuIds, setHeroMenuIds] = useState([]);
  const [savingHero, setSavingHero] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [modalTableNumber, setModalTableNumber] = useState("");
  const [modalTableLabel, setModalTableLabel] = useState("");
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [printItems, setPrintItems] = useState([]);

  const fetchQrState = useCallback(async () => {
    if (!outletId) return;
    setLoading(true);
    try {
      const [outletRes, ordersRes, tablesRes, menusRes] = await Promise.all([
        axios.get(`${apiBaseUrl}/outlet/${outletId}`),
        axios.get(`${apiBaseUrl}/qr-orders`, {
          params: { outlet_id: outletId, status: orderStatusFilter },
        }),
        axios.get(`${apiBaseUrl}/outlet-tables`, {
          params: { outlet_id: outletId },
        }),
        axios.get(`${apiBaseUrl}/v2/menu`, {
          params: { outlet_id: outletId },
        }),
      ]);
      const outletData = outletRes.data?.data || {};
      setOutletName(outletData.name || "");
      setQrSlug(ordersRes.data?.qr_slug || outletData.qr_slug || "");
      setQrEnabled(Boolean(ordersRes.data?.enabled ?? outletData.is_qr_order_enabled));
      setOrders(ordersRes.data?.data || []);
      setTables(tablesRes.data?.data || []);
      setMenus(menusRes.data?.data || []);
      setHeroMenuIds(
        Array.isArray(ordersRes.data?.hero_menu_ids)
          ? ordersRes.data.hero_menu_ids.map((id) => Number(id))
          : []
      );
    } catch (err) {
      message.error(err.response?.data?.message || "Gagal memuat data Table & QR");
    } finally {
      setLoading(false);
    }
  }, [apiBaseUrl, outletId, orderStatusFilter]);

  useEffect(() => {
    fetchQrState();
  }, [fetchQrState]);

  const submitAddTable = async (rawNumber, label = "") => {
    const clean = String(rawNumber || "").replace(/\D/g, "").trim();
    if (!outletId) {
      message.error("Outlet tidak ditemukan pada akun ini.");
      return false;
    }
    if (!clean) {
      message.warning("Masukkan nomor meja (angka).");
      return false;
    }
    setSavingTable(true);
    try {
      await axios.post(`${apiBaseUrl}/outlet-tables`, {
        outlet_id: outletId,
        table_number: clean,
        label: label.trim() || null,
      });
      message.success(`Meja ${clean} ditambahkan`);
      await fetchQrState();
      return true;
    } catch (err) {
      message.error(err.response?.data?.message || "Gagal menambah meja");
      return false;
    } finally {
      setSavingTable(false);
    }
  };

  const handleAddTable = async () => {
    const clean = tableInput.replace(/\D/g, "").trim();
    if (!clean) {
      setModalTableNumber("");
      setModalTableLabel("");
      setAddModalOpen(true);
      return;
    }
    const ok = await submitAddTable(clean);
    if (ok) setTableInput("");
  };

  const handleModalAddSubmit = async () => {
    const ok = await submitAddTable(modalTableNumber, modalTableLabel);
    if (ok) {
      setAddModalOpen(false);
      setModalTableNumber("");
      setModalTableLabel("");
    }
  };

  const handleRemoveTable = async (table) => {
    try {
      await axios.delete(`${apiBaseUrl}/outlet-tables/${table.id}`);
      message.success(`Meja ${table.table_number} dihapus`);
      await fetchQrState();
    } catch (err) {
      message.error(err.response?.data?.message || "Gagal menghapus meja");
    }
  };

  const buildTableUrl = (tableNo) => {
    const base = custBaseUrl.replace(/\/+$/, "");
    return `${base}/menu/${qrSlug}?table=${encodeURIComponent(tableNo)}`;
  };

  const handleSaveHeroMenus = async () => {
    if (!outletId) return;
    setSavingHero(true);
    try {
      await axios.patch(`${apiBaseUrl}/qr-orders/outlet/${outletId}/hero-menus`, {
        menu_ids: heroMenuIds,
      });
      message.success(
        heroMenuIds.length > 0
          ? `Menu Hero (${heroMenuIds.length} item) berhasil disimpan`
          : "Menu Hero direset ke otomatis"
      );
    } catch (err) {
      message.error(err.response?.data?.message || "Gagal menyimpan Menu Hero");
    } finally {
      setSavingHero(false);
    }
  };

  const moveHeroMenu = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= heroMenuIds.length) return;
    const next = [...heroMenuIds];
    [next[index], next[target]] = [next[target], next[index]];
    setHeroMenuIds(next);
  };

  const menuById = useMemo(() => {
    const map = {};
    menus.forEach((m) => {
      map[Number(m.id)] = m;
    });
    return map;
  }, [menus]);

  const handleCopyLink = async (tableNo) => {
    if (!qrSlug) {
      message.warning("QR Slug belum tersedia. Aktifkan QR Self-Order di menu Outlet.");
      return;
    }
    const url = buildTableUrl(tableNo);
    try {
      await navigator.clipboard.writeText(url);
      message.success(`Link Meja ${tableNo} disalin`);
    } catch {
      message.info(url);
    }
  };

  const buildPrintItem = (table) => {
    const tableNo = typeof table === "object" ? table.table_number : table;
    const label = typeof table === "object" ? table.label || "" : "";
    const url = buildTableUrl(tableNo);
    const canvas = document.querySelector(`#qr-card-${tableNo} canvas`);
    const dataUrl = canvas ? canvas.toDataURL("image/png") : "";
    return { tableNo, label, url, dataUrl };
  };

  const handlePrintTableQr = (table) => {
    if (!qrSlug) return;
    setPrintItems([buildPrintItem(table)]);
    setPrintModalOpen(true);
  };

  const handlePrintAllQr = () => {
    if (!qrSlug || tables.length === 0) return;
    setPrintItems(tables.map((t) => buildPrintItem(t)));
    setPrintModalOpen(true);
  };

  const tableLabelMap = useMemo(() => {
    const map = {};
    tables.forEach((t) => {
      if (t.label) map[String(t.table_number)] = t.label;
    });
    return map;
  }, [tables]);

  const formatDateTime = (val) => {
    if (!val) return "-";
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return String(val);
    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(d);
  };

  const statusColor = (s) => {
    if (s === "PENDING") return "orange";
    if (s === "ACCEPTED") return "blue";
    if (s === "PAID") return "green";
    if (s === "REJECTED") return "red";
    return "default";
  };

  const orderColumns = useMemo(
    () => [
      {
        title: "Kode",
        dataIndex: "order_code",
        key: "order_code",
        render: (code) => <Text strong>{code}</Text>,
      },
      {
        title: "Waktu Dibuat",
        dataIndex: "created_at",
        key: "created_at",
        render: (val) => <Text style={{ fontSize: 12 }}>{formatDateTime(val)}</Text>,
      },
      {
        title: "Meja",
        dataIndex: "table_number",
        key: "table_number",
        render: (num) => {
          const lbl = tableLabelMap[String(num)];
          return `Meja ${num}${lbl ? ` (${lbl})` : ""}`;
        },
      },
      {
        title: "Total",
        dataIndex: "total",
        key: "total",
        render: (val, record) => (
          <div>
            <Text strong>Rp {Number(val || 0).toLocaleString("id-ID")}</Text>
            {record.voucher_code && (
              <div>
                <Tag color="purple" style={{ fontSize: 10, marginTop: 2 }}>
                  {record.voucher_code}
                </Tag>
              </div>
            )}
          </div>
        ),
      },
      {
        title: "Status",
        dataIndex: "status",
        key: "status",
        render: (s) => <Tag color={statusColor(s)}>{s}</Tag>,
      },
    ],
    [tableLabelMap]
  );

  return (
    <div style={{ padding: 20 }}>
      <div className="page-heading" style={{ marginBottom: 16 }}>
        <Title level={3} style={{ margin: 0 }}>
          Table &amp; QR Management {outletName ? `- ${outletName}` : ""}
        </Title>
        <Text type="secondary">
          Daftarkan nomor meja outlet Anda untuk membuat QR Self-Order pelanggan.
        </Text>
      </div>

      {!qrEnabled && !loading && (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
          title="QR Self-Order belum aktif untuk outlet ini"
          description="Aktifkan QR Self-Order melalui menu Outlet -> Edit Outlet agar slug QR dibuat dan pelanggan bisa memesan."
        />
      )}

      <Card style={{ marginBottom: 16 }}>
        <Space wrap size="middle" style={{ width: "100%", justifyContent: "space-between" }}>
          <Space wrap>
            <Tag color={qrEnabled ? "green" : "red"}>
              QR Self-Order: {qrEnabled ? "AKTIF" : "NONAKTIF"}
            </Tag>
            <Tag color={qrSlug ? "blue" : "default"}>
              Slug: {qrSlug || "Belum ada"}
            </Tag>
          </Space>
          <Button onClick={fetchQrState} loading={loading}>
            Refresh
          </Button>
        </Space>
      </Card>

      <Card
        title={`Menu Hero Customer (${heroMenuIds.length}/10)`}
        extra={
          <Space>
            {heroMenuIds.length > 0 && (
              <Button size="small" onClick={() => setHeroMenuIds([])}>
                Reset Otomatis
              </Button>
            )}
            <Button type="primary" size="small" loading={savingHero} onClick={handleSaveHeroMenus}>
              Simpan Menu Hero
            </Button>
          </Space>
        }
        style={{ marginBottom: 16 }}
      >
        <Space orientation="vertical" size="small" style={{ width: "100%" }}>
          <Text type="secondary" style={{ fontSize: 12 }}>
            Pilih dan atur urutan menu yang tampil di bagian atas (Hero: Rekomendasi &amp; Lagi Rame) pada halaman customer. Kosongkan untuk otomatis menampilkan 3 menu paling atas.
          </Text>
          <Select
            mode="multiple"
            showSearch
            allowClear
            style={{ width: "100%" }}
            placeholder="Cari dan pilih menu hero..."
            value={heroMenuIds}
            onChange={(vals) => setHeroMenuIds((vals || []).slice(0, 10))}
            optionFilterProp="label"
            options={menus.map((m) => ({
              value: Number(m.id),
              label: `${m.name} — Rp ${Number(m.price || 0).toLocaleString("id-ID")}${m.menu_type ? ` (${m.menu_type})` : ""}`,
            }))}
          />
          {heroMenuIds.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 4 }}>
              {heroMenuIds.map((id, idx) => {
                const m = menuById[Number(id)];
                return (
                  <Tag
                    key={id}
                    color="blue"
                    style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "4px 8px" }}
                  >
                    <span>
                      #{idx + 1} {m ? m.name : `Menu #${id}`}
                    </span>
                    {idx > 0 && (
                      <Button
                        type="text"
                        size="small"
                        style={{ padding: "0 2px", height: "auto" }}
                        onClick={() => moveHeroMenu(idx, -1)}
                      >
                        ←
                      </Button>
                    )}
                    {idx < heroMenuIds.length - 1 && (
                      <Button
                        type="text"
                        size="small"
                        style={{ padding: "0 2px", height: "auto" }}
                        onClick={() => moveHeroMenu(idx, 1)}
                      >
                        →
                      </Button>
                    )}
                  </Tag>
                );
              })}
            </div>
          )}
        </Space>
      </Card>

      <Card
        title={`Daftar Meja & QR Code (${tables.length})`}
        extra={
          <Button
            type="primary"
            disabled={!qrSlug || tables.length === 0}
            onClick={handlePrintAllQr}
          >
            Print Semua QR
          </Button>
        }
        style={{ marginBottom: 16 }}
      >
        <Space style={{ marginBottom: 16 }} wrap>
          <Input
            style={{ width: 180 }}
            value={tableInput}
            onChange={(e) => setTableInput(e.target.value.replace(/\D/g, ""))}
            placeholder="Nomor meja (angka)"
            onPressEnter={handleAddTable}
          />
          <Button type="primary" onClick={handleAddTable} loading={savingTable}>
            Tambah Meja
          </Button>
        </Space>

        {tables.length === 0 ? (
          <Text type="secondary">
            Belum ada meja terdaftar pada outlet ini. Tambahkan nomor meja di atas.
          </Text>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
              gap: 16,
            }}
          >
            {tables.map((table) => {
              const tableNo = table.table_number;
              const url = qrSlug ? buildTableUrl(tableNo) : "";
              return (
                <Card
                  key={table.id}
                  id={`qr-card-${tableNo}`}
                  size="small"
                  title={`Meja ${tableNo}${table.label ? ` (${table.label})` : ""}`}
                  extra={
                    <Button
                      type="link"
                      danger
                      size="small"
                      onClick={() => handleRemoveTable(table)}
                    >
                      Hapus
                    </Button>
                  }
                >
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
                    {url ? (
                      <>
                        <QRCode value={url} size={150} />
                        <Text type="secondary" style={{ fontSize: 11, textAlign: "center" }} ellipsis>
                          {url}
                        </Text>
                      </>
                    ) : (
                      <Text type="secondary" style={{ fontSize: 12, textAlign: "center" }}>
                        Slug QR belum tersedia
                      </Text>
                    )}
                    <Space>
                      <Button size="small" disabled={!url} onClick={() => handleCopyLink(tableNo)}>
                        Copy Link
                      </Button>
                      <Button
                        size="small"
                        type="primary"
                        disabled={!url}
                        onClick={() => handlePrintTableQr(table)}
                      >
                        Print QR
                      </Button>
                    </Space>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </Card>

      <Card
        title={`Order QR Masuk (${orders.length})`}
        extra={
          <Space>
            <Text type="secondary" style={{ fontSize: 12 }}>
              Klik baris untuk lihat item
            </Text>
            <Select
              size="small"
              value={orderStatusFilter}
              onChange={setOrderStatusFilter}
              style={{ width: 130 }}
              options={[
                { value: "PENDING", label: "PENDING" },
                { value: "ACCEPTED", label: "ACCEPTED" },
                { value: "PAID", label: "PAID" },
                { value: "REJECTED", label: "REJECTED" },
                { value: "EXPIRED", label: "EXPIRED" },
              ]}
            />
          </Space>
        }
      >
        <Table
          rowKey="id"
          columns={orderColumns}
          dataSource={orders}
          loading={loading}
          pagination={{ pageSize: 8 }}
          onRow={(record) => ({
            onClick: () => setSelectedOrder(record),
            style: { cursor: "pointer" },
          })}
        />
      </Card>

      <Modal
        open={Boolean(selectedOrder)}
        onCancel={() => setSelectedOrder(null)}
        title={selectedOrder ? `Detail Order ${selectedOrder.order_code}` : "Detail Order"}
        width={620}
        footer={[
          <Button key="close" type="primary" onClick={() => setSelectedOrder(null)}>
            Tutup
          </Button>,
        ]}
      >
        {selectedOrder && (
          <div>
            <Descriptions bordered size="small" column={2}>
              <Descriptions.Item label="Kode Order">{selectedOrder.order_code}</Descriptions.Item>
              <Descriptions.Item label="Status">
                <Tag color={statusColor(selectedOrder.status)}>{selectedOrder.status}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Meja">
                Meja {selectedOrder.table_number}
                {tableLabelMap[String(selectedOrder.table_number)]
                  ? ` (${tableLabelMap[String(selectedOrder.table_number)]})`
                  : ""}
              </Descriptions.Item>
              <Descriptions.Item label="Waktu Dibuat">
                {formatDateTime(selectedOrder.created_at)}
              </Descriptions.Item>
              <Descriptions.Item label="Pelanggan">{selectedOrder.customer_name || "-"}</Descriptions.Item>
              <Descriptions.Item label="No. HP / WA">{selectedOrder.customer_phone || "-"}</Descriptions.Item>
              <Descriptions.Item label="Metode Bayar">{selectedOrder.payment_method || "-"}</Descriptions.Item>
              <Descriptions.Item label="Voucher">
                {selectedOrder.voucher_code ? (
                  <Tag color="purple">{selectedOrder.voucher_code}</Tag>
                ) : (
                  "-"
                )}
              </Descriptions.Item>
            </Descriptions>

            <Divider style={{ margin: "14px 0 10px" }}>Daftar Item Pesanan</Divider>
            <Table
              size="small"
              rowKey={(_, idx) => idx}
              pagination={false}
              dataSource={selectedOrder.items || []}
              columns={[
                {
                  title: "Menu",
                  dataIndex: "name",
                  key: "name",
                  render: (name, item) => (
                    <div>
                      <Text strong>{name}</Text>
                      {item.variant_name && (
                        <div>
                          <Text type="secondary" style={{ fontSize: 11 }}>
                            Varian: {item.variant_name}
                          </Text>
                        </div>
                      )}
                      {item.note && (
                        <div>
                          <Text type="warning" style={{ fontSize: 11 }}>
                            Catatan: {item.note}
                          </Text>
                        </div>
                      )}
                    </div>
                  ),
                },
                { title: "Qty", dataIndex: "qty", key: "qty", width: 60, align: "center" },
                {
                  title: "Harga",
                  dataIndex: "unit_price",
                  key: "unit_price",
                  align: "right",
                  render: (v) => `Rp ${Number(v || 0).toLocaleString("id-ID")}`,
                },
                {
                  title: "Subtotal",
                  dataIndex: "line_total",
                  key: "line_total",
                  align: "right",
                  render: (v) => `Rp ${Number(v || 0).toLocaleString("id-ID")}`,
                },
              ]}
            />

            <div style={{ marginTop: 12, textAlign: "right" }}>
              <div>
                <Text type="secondary">Subtotal: </Text>
                <Text>Rp {Number(selectedOrder.subtotal || 0).toLocaleString("id-ID")}</Text>
              </div>
              {Number(selectedOrder.discount_amount || 0) > 0 && (
                <div>
                  <Text type="success">
                    Diskon{selectedOrder.voucher_code ? ` (${selectedOrder.voucher_code})` : ""}:{" "}
                  </Text>
                  <Text type="success">
                    -Rp {Number(selectedOrder.discount_amount || 0).toLocaleString("id-ID")}
                  </Text>
                </div>
              )}
              <div style={{ marginTop: 4 }}>
                <Text strong style={{ fontSize: 15 }}>
                  Total: Rp {Number(selectedOrder.total || 0).toLocaleString("id-ID")}
                </Text>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={addModalOpen}
        title="Tambah Meja Baru"
        onCancel={() => setAddModalOpen(false)}
        onOk={handleModalAddSubmit}
        okText="Simpan"
        cancelText="Batal"
        confirmLoading={savingTable}
      >
        <Space orientation="vertical" size="middle" style={{ width: "100%", marginTop: 8 }}>
          <div>
            <Text strong style={{ display: "block", marginBottom: 4 }}>
              Nomor Meja
            </Text>
            <Input
              value={modalTableNumber}
              onChange={(e) => setModalTableNumber(e.target.value.replace(/\D/g, ""))}
              placeholder="Contoh: 1, 2, 10"
              onPressEnter={handleModalAddSubmit}
              autoFocus
            />
          </div>
          <div>
            <Text strong style={{ display: "block", marginBottom: 4 }}>
              Label / Area (Opsional)
            </Text>
            <Input
              value={modalTableLabel}
              onChange={(e) => setModalTableLabel(e.target.value)}
              placeholder="Contoh: Indoor, Outdoor, Lantai 2"
              onPressEnter={handleModalAddSubmit}
            />
          </div>
        </Space>
      </Modal>

      <QrPrintModal
        open={printModalOpen}
        onClose={() => setPrintModalOpen(false)}
        items={printItems}
        outletName={outletName}
      />
    </div>
  );
};

export default QrManagement;
