import React, { useMemo, useRef, useState } from "react";
import { Button, Checkbox, Input, InputNumber, Modal, Radio, Select, Space, Typography, message } from "antd";

const { Text } = Typography;

const DEFAULT_LOGO_PATH = "/assets/images/brand/gaspoll.png";

const TEMPLATES = [
  {
    id: "tent",
    name: "Table Tent",
    desc: "Header aksen + badge meja + tutorial ikon",
  },
  {
    id: "minimal",
    name: "Minimalist Sticker",
    desc: "Bersih, border tipis, cocok untuk stiker meja",
  },
  {
    id: "thermal",
    name: "Thermal (B&W)",
    desc: "Hitam-putih kontras tinggi untuk printer thermal",
  },
  {
    id: "dark",
    name: "Modern Dark",
    desc: "Kartu gelap kontras dengan frame QR putih",
  },
];

const SIZE_PRESETS = [
  { id: "sticker-50", label: "Stiker Kecil (50 × 65 mm)", widthMm: 50, heightMm: 65, compact: true },
  { id: "sticker-70", label: "Stiker Sedang (70 × 90 mm)", widthMm: 70, heightMm: 90, compact: false },
  { id: "sticker-100", label: "Stiker Besar (100 × 125 mm)", widthMm: 100, heightMm: 125, compact: false },
  { id: "a6", label: "Table Tent A6 (105 × 148 mm)", widthMm: 105, heightMm: 148, compact: false },
  { id: "a5", label: "Standee A5 (148 × 210 mm)", widthMm: 148, heightMm: 210, compact: false },
  { id: "thermal-58", label: "Thermal 58 mm (54 × 85 mm)", widthMm: 54, heightMm: 85, compact: true },
  { id: "thermal-80", label: "Thermal 80 mm (72 × 105 mm)", widthMm: 72, heightMm: 105, compact: false },
  { id: "a4-grid", label: "Kertas A4 (Grid Multi-Kartu)", widthMm: 210, heightMm: 297, isA4Grid: true, compact: false },
  { id: "custom", label: "Ukuran Custom (mm)", widthMm: 80, heightMm: 100, compact: false },
];

const DEFAULT_STEPS = [
  { title: "Open Camera", icon: "camera" },
  { title: "Scan QR", icon: "scan" },
  { title: "Pick Order", icon: "order" },
];

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getStepSvg(icon) {
  if (icon === "camera") {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>`;
  }
  if (icon === "scan") {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><rect x="7" y="7" width="10" height="10" rx="1"/></svg>`;
  }
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>`;
}

function buildCardHtml({
  templateId,
  outletName,
  tableNo,
  tableLabel,
  dataUrl,
  logoSrc,
  showLogo,
  showTutorial,
  steps,
  cardWidthMm,
  cardHeightMm,
}) {
  const scale = Math.max(0.55, Math.min(1.6, cardWidthMm / 85));
  const qrSizeMm = Math.round(Math.min(cardWidthMm * 0.56, cardHeightMm * 0.44) * 10) / 10;
  const safeOutlet = escapeHtml(outletName || "Gaspol Order");
  const safeTable = escapeHtml(tableNo);
  const safeLabel = escapeHtml(tableLabel || "");
  const safeLogo = escapeHtml(logoSrc);

  const logoHtml =
    showLogo && safeLogo
      ? `<div class="qr-logo-wrap"><img class="qr-logo" src="${safeLogo}" alt="Logo" onerror="this.parentElement.style.display='none'" /></div>`
      : "";

  const tutorialHtml = showTutorial
    ? `<div class="qr-tutorial">
        ${steps
          .map(
            (st, idx) => `
          <div class="qr-step">
            <div class="qr-step-icon">${getStepSvg(st.icon)}</div>
            <div class="qr-step-text">${idx + 1}. ${escapeHtml(st.title)}</div>
          </div>`
          )
          .join('<div class="qr-step-arrow">›</div>')}
      </div>`
    : "";

  return `
    <div class="qr-sheet tpl-${templateId}" style="width:${cardWidthMm}mm;height:${cardHeightMm}mm;--s:${scale};">
      <div class="qr-header">
        ${logoHtml}
        <div class="qr-outlet">${safeOutlet}</div>
        <div class="qr-badge">SCAN TO ORDER</div>
      </div>
      <div class="qr-table-wrap">
        <div class="qr-table-title">MEJA ${safeTable}${safeLabel ? ` <span class="qr-table-label">(${safeLabel})</span>` : ""}</div>
      </div>
      <div class="qr-frame">
        ${dataUrl ? `<img src="${dataUrl}" alt="QR Meja ${safeTable}" style="width:${qrSizeMm}mm;height:${qrSizeMm}mm;" />` : `<div class="qr-missing">QR</div>`}
      </div>
      ${tutorialHtml}
    </div>
  `;
}

function buildPrintCss(pageWidthMm, pageHeightMm, isA4Grid) {
  return `
    @page {
      size: ${pageWidthMm}mm ${pageHeightMm}mm;
      margin: ${isA4Grid ? "8mm" : "0"};
    }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    html, body { margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #fff; }
    .print-wrap {
      ${
        isA4Grid
          ? "display: flex; flex-wrap: wrap; gap: 6mm; align-content: flex-start;"
          : "display: flex; flex-direction: column; align-items: center;"
      }
    }
    .page-break { page-break-after: always; }
    .qr-sheet {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      padding: calc(4mm * var(--s));
      overflow: hidden;
      text-align: center;
      border-radius: calc(2.5mm * var(--s));
    }
    .qr-header { width: 100%; display: flex; flex-direction: column; align-items: center; gap: calc(1mm * var(--s)); }
    .qr-logo-wrap { display: flex; align-items: center; justify-content: center; padding: calc(0.8mm * var(--s)) calc(2mm * var(--s)); border-radius: calc(1.5mm * var(--s)); background: rgba(255,255,255,0.92); }
    .qr-logo { max-height: calc(6.5mm * var(--s)); max-width: calc(26mm * var(--s)); object-fit: contain; display: block; }
    .qr-outlet { font-size: calc(3.2mm * var(--s)); font-weight: 700; letter-spacing: 0.03em; text-transform: uppercase; line-height: 1.2; }
    .qr-badge { font-size: calc(2.2mm * var(--s)); font-weight: 700; letter-spacing: 0.08em; padding: calc(0.7mm * var(--s)) calc(2.2mm * var(--s)); border-radius: 99px; }
    .qr-table-wrap { display: flex; flex-direction: column; align-items: center; margin: calc(0.8mm * var(--s)) 0; }
    .qr-table-title { font-size: calc(4.8mm * var(--s)); font-weight: 800; letter-spacing: 0.03em; line-height: 1.15; }
    .qr-table-label { font-size: calc(3.1mm * var(--s)); font-weight: 600; opacity: 0.8; }
    .qr-frame { padding: calc(1.8mm * var(--s)); border-radius: calc(2mm * var(--s)); background: #fff; display: inline-flex; align-items: center; justify-content: center; }
    .qr-frame img { display: block; object-fit: contain; }
    .qr-tutorial {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: calc(1.2mm * var(--s));
      padding-top: calc(1.5mm * var(--s));
    }
    .qr-step { display: flex; flex-direction: column; align-items: center; gap: calc(0.6mm * var(--s)); flex: 1; min-width: 0; }
    .qr-step-icon { width: calc(4.2mm * var(--s)); height: calc(4.2mm * var(--s)); display: flex; align-items: center; justify-content: center; }
    .qr-step-icon svg { width: 100%; height: 100%; }
    .qr-step-text { font-size: calc(2mm * var(--s)); font-weight: 600; line-height: 1.15; word-break: break-word; }
    .qr-step-arrow { font-size: calc(3mm * var(--s)); font-weight: 700; opacity: 0.55; margin-top: calc(-1.5mm * var(--s)); }
    .qr-url { font-size: calc(1.7mm * var(--s)); opacity: 0.65; word-break: break-all; max-width: 100%; line-height: 1.15; }

    /* Template: tent */
    .tpl-tent { background: #ffffff; border: 0.4mm solid #d8dce0; color: #131416; }
    .tpl-tent .qr-header { background: #1b6c80; color: #ffffff; margin: calc(-4mm * var(--s)) calc(-4mm * var(--s)) 0; padding: calc(2.8mm * var(--s)) calc(3mm * var(--s)); width: calc(100% + 8mm * var(--s)); }
    .tpl-tent .qr-badge { background: rgba(255,255,255,0.2); color: #ffffff; }
    .tpl-tent .qr-frame { border: 0.35mm solid #e2e6ea; }
    .tpl-tent .qr-step-icon { color: #1b6c80; }
    .tpl-tent .qr-tutorial { border-top: 0.25mm dashed #d8dce0; }

    /* Template: minimal */
    .tpl-minimal { background: #ffffff; border: 0.35mm solid #131416; color: #131416; }
    .tpl-minimal .qr-badge { border: 0.25mm solid #131416; color: #131416; }
    .tpl-minimal .qr-frame { border: 0.25mm solid #e5e7eb; }
    .tpl-minimal .qr-tutorial { border-top: 0.25mm solid #e5e7eb; }

    /* Template: thermal */
    .tpl-thermal { background: #ffffff; border: 0.4mm dashed #000000; color: #000000; border-radius: 0; }
    .tpl-thermal .qr-badge { border: 0.35mm solid #000000; color: #000000; }
    .tpl-thermal .qr-frame { border: 0.35mm solid #000000; border-radius: 0; }
    .tpl-thermal .qr-tutorial { border-top: 0.35mm dashed #000000; }

    /* Template: dark */
    .tpl-dark { background: #131416; border: 0.4mm solid #131416; color: #ffffff; }
    .tpl-dark .qr-badge { background: #1b6c80; color: #ffffff; }
    .tpl-dark .qr-table-title { color: #ffffff; }
    .tpl-dark .qr-step-icon { color: #5eead4; }
    .tpl-dark .qr-tutorial { border-top: 0.25mm solid rgba(255,255,255,0.2); }
    .tpl-dark .qr-url { color: rgba(255,255,255,0.75); }
  `;
}

const QrPrintModal = ({ open, onClose, items, outletName }) => {
  const [templateId, setTemplateId] = useState("tent");
  const [sizeId, setSizeId] = useState("sticker-70");
  const [customWidthMm, setCustomWidthMm] = useState(80);
  const [customHeightMm, setCustomHeightMm] = useState(100);
  const [showTutorial, setShowTutorial] = useState(true);
  const [showLogo, setShowLogo] = useState(true);
  const [customLogoDataUrl, setCustomLogoDataUrl] = useState("");
  const logoInputRef = useRef(null);
  const [step1, setStep1] = useState(DEFAULT_STEPS[0].title);
  const [step2, setStep2] = useState(DEFAULT_STEPS[1].title);
  const [step3, setStep3] = useState(DEFAULT_STEPS[2].title);

  const defaultLogoUrl = useMemo(() => {
    if (typeof window === "undefined") return DEFAULT_LOGO_PATH;
    return `${window.location.origin}${DEFAULT_LOGO_PATH}`;
  }, []);

  const activeLogoSrc = customLogoDataUrl || defaultLogoUrl;

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      message.error("File harus berupa gambar (PNG, JPG, SVG, WebP)");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setCustomLogoDataUrl(reader.result);
        setShowLogo(true);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const selectedPreset = useMemo(
    () => SIZE_PRESETS.find((s) => s.id === sizeId) || SIZE_PRESETS[1],
    [sizeId]
  );

  const dims = useMemo(() => {
    if (sizeId === "custom") {
      return {
        pageWidthMm: Math.max(40, Number(customWidthMm) || 80),
        pageHeightMm: Math.max(50, Number(customHeightMm) || 100),
        cardWidthMm: Math.max(40, Number(customWidthMm) || 80),
        cardHeightMm: Math.max(50, Number(customHeightMm) || 100),
        isA4Grid: false,
      };
    }
    if (selectedPreset.isA4Grid) {
      return {
        pageWidthMm: 210,
        pageHeightMm: 297,
        cardWidthMm: 90,
        cardHeightMm: 120,
        isA4Grid: true,
      };
    }
    return {
      pageWidthMm: selectedPreset.widthMm,
      pageHeightMm: selectedPreset.heightMm,
      cardWidthMm: selectedPreset.widthMm,
      cardHeightMm: selectedPreset.heightMm,
      isA4Grid: false,
    };
  }, [sizeId, customWidthMm, customHeightMm, selectedPreset]);

  const steps = useMemo(
    () => [
      { title: step1 || "Open Camera", icon: "camera" },
      { title: step2 || "Scan QR", icon: "scan" },
      { title: step3 || "Pick Order", icon: "order" },
    ],
    [step1, step2, step3]
  );

  const previewItem = items && items.length > 0 ? items[0] : null;
  const previewCardHtml = useMemo(() => {
    if (!previewItem) return "";
    return buildCardHtml({
      templateId,
      outletName,
      tableNo: previewItem.tableNo,
      tableLabel: previewItem.label,
      dataUrl: previewItem.dataUrl,
      logoSrc: activeLogoSrc,
      showLogo,
      showTutorial,
      steps,
      cardWidthMm: dims.cardWidthMm,
      cardHeightMm: dims.cardHeightMm,
    });
  }, [previewItem, templateId, outletName, activeLogoSrc, showLogo, showTutorial, steps, dims]);

  const handlePrint = () => {
    if (!items || items.length === 0) return;
    const w = window.open("", "_blank", "width=720,height=820");
    if (!w) return;

    const cardsMarkup = items
      .map((item, idx) => {
        const card = buildCardHtml({
          templateId,
          outletName,
          tableNo: item.tableNo,
          tableLabel: item.label,
          dataUrl: item.dataUrl,
          logoSrc: activeLogoSrc,
          showLogo,
          showTutorial,
          steps,
          cardWidthMm: dims.cardWidthMm,
          cardHeightMm: dims.cardHeightMm,
        });
        const needsBreak = !dims.isA4Grid && idx < items.length - 1;
        return needsBreak ? `<div class="page-break">${card}</div>` : card;
      })
      .join("");

    const css = buildPrintCss(dims.pageWidthMm, dims.pageHeightMm, dims.isA4Grid);
    w.document.write(
      `<!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Print QR - ${escapeHtml(outletName || "Outlet")}</title>
          <style>${css}</style>
        </head>
        <body>
          <div class="print-wrap">${cardsMarkup}</div>
          <script>window.onload=function(){setTimeout(function(){window.print();},150);};</script>
        </body>
      </html>`
    );
    w.document.close();
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      title={`Cetak QR Code (${items?.length || 0} Meja)`}
      width={780}
      footer={[
        <Button key="cancel" onClick={onClose}>
          Batal
        </Button>,
        <Button key="print" type="primary" onClick={handlePrint} disabled={!items || items.length === 0}>
          Cetak Sekarang
        </Button>,
      ]}
    >
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, alignItems: "start" }}>
        <Space orientation="vertical" size="middle" style={{ width: "100%" }}>
          <div>
            <Text strong style={{ display: "block", marginBottom: 6 }}>
              1. Pilih Template
            </Text>
            <Radio.Group
              value={templateId}
              onChange={(e) => setTemplateId(e.target.value)}
              style={{ width: "100%" }}
            >
              <Space orientation="vertical" style={{ width: "100%" }}>
                {TEMPLATES.map((tpl) => (
                  <Radio key={tpl.id} value={tpl.id}>
                    <Text strong>{tpl.name}</Text>{" "}
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      — {tpl.desc}
                    </Text>
                  </Radio>
                ))}
              </Space>
            </Radio.Group>
          </div>

          <div>
            <Text strong style={{ display: "block", marginBottom: 6 }}>
              2. Ukuran Cetak / Stiker
            </Text>
            <Select
              value={sizeId}
              onChange={setSizeId}
              style={{ width: "100%" }}
              options={SIZE_PRESETS.map((p) => ({ value: p.id, label: p.label }))}
            />
            {sizeId === "custom" && (
              <Space style={{ marginTop: 8 }}>
                <InputNumber
                  min={40}
                  max={300}
                  value={customWidthMm}
                  onChange={setCustomWidthMm}
                  suffix="mm (L)"
                />
                <InputNumber
                  min={50}
                  max={400}
                  value={customHeightMm}
                  onChange={setCustomHeightMm}
                  suffix="mm (T)"
                />
              </Space>
            )}
          </div>

          <div>
            <Checkbox checked={showLogo} onChange={(e) => setShowLogo(e.target.checked)}>
              <Text strong>Tampilkan Logo</Text>
            </Checkbox>
            {showLogo && (
              <div style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: "none" }}
                  onChange={handleLogoUpload}
                />
                <Button size="small" onClick={() => logoInputRef.current?.click()}>
                  Import Logo Custom
                </Button>
                {customLogoDataUrl && (
                  <Button size="small" danger type="link" onClick={() => setCustomLogoDataUrl("")}>
                    Reset ke Logo Gaspol
                  </Button>
                )}
              </div>
            )}
          </div>

          <div>
            <Checkbox checked={showTutorial} onChange={(e) => setShowTutorial(e.target.checked)}>
              <Text strong>Tampilkan Tutorial di Bawah QR</Text>
            </Checkbox>
            {showTutorial && (
              <Space orientation="vertical" size="small" style={{ width: "100%", marginTop: 8 }}>
                <Input size="small" prefix={<Text type="secondary">1.</Text>} value={step1} onChange={(e) => setStep1(e.target.value)} />
                <Input size="small" prefix={<Text type="secondary">2.</Text>} value={step2} onChange={(e) => setStep2(e.target.value)} />
                <Input size="small" prefix={<Text type="secondary">3.</Text>} value={step3} onChange={(e) => setStep3(e.target.value)} />
              </Space>
            )}
          </div>
        </Space>

        <div
          style={{
            background: "#f4f6f8",
            border: "1px solid #e5e7eb",
            borderRadius: 8,
            padding: 16,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 8,
            minHeight: 360,
            overflow: "auto",
          }}
        >
          <Text type="secondary" style={{ fontSize: 12 }}>
            Preview ({dims.cardWidthMm} × {dims.cardHeightMm} mm)
          </Text>
          <style>{buildPrintCss(dims.pageWidthMm, dims.pageHeightMm, false)}</style>
          <div
            style={{
              transform: dims.cardWidthMm > 105 ? "scale(0.62)" : "scale(0.88)",
              transformOrigin: "top center",
            }}
            dangerouslySetInnerHTML={{ __html: previewCardHtml }}
          />
        </div>
      </div>
    </Modal>
  );
};

export default QrPrintModal;
