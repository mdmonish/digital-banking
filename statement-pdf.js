"use strict";

// ---------------------------------------------------------------------------
// Bankist — PDF account statement
//
// Draws an A4 statement with jsPDF, page by page:
//   page 1  : logo + title, account holder, statement details, 4 summary boxes
//   page 2+ : compact header (who / which period) so every page stands alone
//   table   : Date | Description | Type | Money in | Money out | Balance
//             with "brought / carried forward" rows between pages
//   end     : totals row, "End of statement", "Page X of Y" on every page
// When a Type filter is active the running balance would be misleading, so
// the Balance column and opening / closing balances are left out.
//
// jsPDF and the fonts are loaded only the first time a statement is
// downloaded, so they don't slow down the app.
// ---------------------------------------------------------------------------
(function () {
  const VENDOR = ["vendor/jspdf.umd.min.js", "vendor/statement-assets.js"];

  // ---- lazy loading -------------------------------------------------------
  let loading;
  const loadScript = src =>
    new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = resolve;
      s.onerror = () => reject(new Error(`Could not load ${src}`));
      document.head.appendChild(s);
    });

  const loadVendor = () =>
    (loading ??= VENDOR.reduce((p, src) => p.then(() => loadScript(src)), Promise.resolve()).catch(
      err => {
        loading = null; // allow a retry
        throw err;
      }
    ));

  // ---- design tokens (mm / pt) -------------------------------------------
  const PAGE_W = 210;
  const PAGE_H = 297;
  const M = 16; // side margin
  const W = PAGE_W - M * 2;
  const ROW_H = 8;
  const TABLE_BOTTOM = 270; // last row must end above this (footer below)

  const C = {
    ink: "#1f2a37",
    soft: "#5b6573",
    faint: "#8a939e",
    line: "#e3e7ec",
    rowLine: "#eceff2",
    zebra: "#fafbfc",
    panel: "#f6f8f7",
    brand: "#0f3d2e",
    lime: "#9be15d",
    green: "#39b385",
    inText: "#1f8a5f",
    outText: "#c2185b",
    statusOk: "#e4f6ee",
    statusClosed: "#fdebef",
  };

  const TAG = {
    deposit: "#39b385",
    withdrawal: "#e52a5a",
    sent: "#d63a7a",
    received: "#1f9d73",
    loan: "#6a5ce0",
    interest: "#e9a00c",
  };

  // ---- small drawing helpers ---------------------------------------------
  const makeKit = function (doc, fmt) {
    const font = (style, size, color = C.ink) => {
      doc.setFont("Poppins", style);
      doc.setFontSize(size);
      doc.setTextColor(color);
    };
    const text = (str, x, y, opts) => doc.text(String(str), x, y, opts);

    // Caps label with a little letter spacing, like the web design
    const caps = (str, x, y, opts = {}) => {
      doc.setCharSpace(0.25);
      text(str.toUpperCase(), x, y, opts);
      doc.setCharSpace(0);
    };

    // Shorten text with "…" so it fits a column
    const fit = (str, maxW) => {
      if (doc.getTextWidth(str) <= maxW) return str;
      let s = str;
      while (s.length > 1 && doc.getTextWidth(s + "…") > maxW) s = s.slice(0, -1);
      return s.trimEnd() + "…";
    };

    const fill = (hex, x, y, w, h, r = 0) => {
      doc.setFillColor(hex);
      r ? doc.roundedRect(x, y, w, h, r, r, "F") : doc.rect(x, y, w, h, "F");
    };

    const hline = (y, color = C.line, width = 0.2, x1 = M, x2 = M + W) => {
      doc.setDrawColor(color);
      doc.setLineWidth(width);
      doc.line(x1, y, x2, y);
    };

    // Green top band, drawn as thin slices to imitate the CSS gradient
    const band = () => {
      const a = [0x39, 0xb3, 0x85];
      const b = [0x9b, 0xe1, 0x5d];
      const steps = 60;
      for (let i = 0; i < steps; i++) {
        const t = i / (steps - 1);
        const c = a.map((v, k) => Math.round(v + (b[k] - v) * t));
        doc.setFillColor(c[0], c[1], c[2]);
        doc.rect((PAGE_W / steps) * i, 0, PAGE_W / steps + 0.3, 4.5, "F");
      }
    };

    const pill = (label, x, yMid, bg, fg = "#ffffff", size = 6.2) => {
      font("bold", size, fg);
      doc.setCharSpace(0.15);
      const tw = doc.getTextWidth(label.toUpperCase()) + label.length * 0.15;
      const w = tw + 4;
      fill(bg, x, yMid - 2.1, w, 4.2, 2.1);
      text(label.toUpperCase(), x + 2, yMid + 0.85);
      doc.setCharSpace(0);
      return w;
    };

    return { font, text, caps, fit, fill, hline, band, pill, fmt };
  };

  // ---- main ---------------------------------------------------------------
  const build = function (data) {
    const { jsPDF } = window.jspdf;
    const A = window.BANKIST_PDF_ASSETS;
    const doc = new jsPDF({ unit: "mm", format: "a4", compress: true });

    doc.addFileToVFS("Poppins-Regular.ttf", A.fonts.regular);
    doc.addFileToVFS("Poppins-Medium.ttf", A.fonts.medium);
    doc.addFileToVFS("Poppins-Bold.ttf", A.fonts.bold);
    doc.addFont("Poppins-Regular.ttf", "Poppins", "normal");
    doc.addFont("Poppins-Medium.ttf", "Poppins", "medium");
    doc.addFont("Poppins-Bold.ttf", "Poppins", "bold");

    const { account, rows, showBalance } = data;
    const money = v =>
      new Intl.NumberFormat(account.locale, { style: "currency", currency: account.currency }).format(v);
    // "10 Sep 2026" (Intl writes "Sept" for September in some locales)
    const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const dateFmt = d =>
      `${String(d.getDate()).padStart(2, "0")} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
    const k = makeKit(doc, money);

    const moneyIn = rows.filter(r => r.mov > 0).reduce((s, r) => s + r.mov, 0);
    const moneyOut = rows.filter(r => r.mov < 0).reduce((s, r) => s - r.mov, 0);
    const opening = data.openingBalance;
    const closing = opening + moneyIn - moneyOut;
    const range = `${dateFmt(data.from)} – ${dateFmt(data.to)}`;

    // Column layout (x = left edge, or right edge for numbers)
    const col = showBalance
      ? { date: M + 2, desc: M + 27, descW: 56, type: M + 86, inR: M + 133, outR: M + 155, balR: M + W - 2 }
      : { date: M + 2, desc: M + 27, descW: 74, type: M + 104, inR: M + 152, outR: M + W - 2 };

    // ---------- page headers ----------
    const firstPageHeader = () => {
      k.band();
      doc.addImage(A.logo, "PNG", M, 13, 12, 12);
      k.font("bold", 15, C.brand);
      k.text("Bankist", M + 15, 21.6);

      k.font("bold", 17);
      k.text("Account Statement", M + W, 20, { align: "right" });
      k.font("normal", 8, C.soft);
      k.text(`Generated on ${data.generatedText}`, M + W, 25.5, { align: "right" });

      // Account holder | Statement details panel
      const py = 33;
      k.fill(C.panel, M, py, W, 36, 3);
      const lx = M + 6;
      const rx = M + W / 2 + 4;
      k.font("bold", 6.8, C.soft);
      k.caps("Account holder", lx, py + 7);
      k.caps("Statement details", rx, py + 7);

      k.font("bold", 11.5);
      k.text(k.fit(account.owner, W / 2 - 14), lx, py + 14);

      const kv = (x, y, key, val, valStyle = "normal") => {
        k.font("normal", 8.6, C.soft);
        k.text(key, x, y);
        k.font(valStyle, 8.6, C.ink);
        k.text(val, x + 24, y);
      };
      kv(lx, py + 20, "Username", `@${account.username}`);
      kv(lx, py + 25.2, "Currency", `${account.currency} (${money(0).replace(/[\d.,\s]/g, "")})`);
      k.font("normal", 8.6, C.soft);
      k.text("Status", lx, py + 30.4);
      const active = account.status !== "closed";
      k.pill(active ? "Active" : "Closed", lx + 24, py + 29.5, active ? C.statusOk : C.statusClosed, active ? C.inText : C.outText, 6.4);

      kv(rx, py + 14, "Period", data.periodName, "bold");
      kv(rx, py + 19.2, "From – to", range);
      kv(rx, py + 24.4, "Type", data.typeLabel);
      kv(rx, py + 29.6, "Transactions", String(rows.length));

      // Summary boxes
      const sy = 74;
      const gap = 3;
      const bw = (W - gap * 3) / 4;
      const boxes = showBalance
        ? [
            ["Opening balance", money(opening), C.ink],
            ["Money in", money(moneyIn), C.inText],
            ["Money out", money(moneyOut), C.outText],
            ["Closing balance", money(closing), "#ffffff", true],
          ]
        : [
            ["Transactions", String(rows.length), C.ink],
            ["Money in", money(moneyIn), C.inText],
            ["Money out", money(moneyOut), C.outText],
            [`Net (${data.typeLabel})`, money(moneyIn - moneyOut), "#ffffff", true],
          ];
      boxes.forEach(([label, value, color, dark], i) => {
        const x = M + i * (bw + gap);
        if (dark) k.fill(C.brand, x, sy, bw, 17, 3);
        else {
          doc.setDrawColor(C.line);
          doc.setLineWidth(0.3);
          doc.roundedRect(x, sy, bw, 17, 3, 3, "S");
        }
        k.font("bold", 6.6, dark ? C.lime : C.soft);
        k.caps(k.fit(label, bw - 8), x + 4, sy + 6);
        k.font("bold", 11.5, color);
        k.text(k.fit(value, bw - 8), x + 4, sy + 13);
      });

      return 100; // y where the table starts
    };

    const nextPageHeader = () => {
      k.band();
      doc.addImage(A.logo, "PNG", M, 11, 8, 8);
      k.font("bold", 10.5, C.brand);
      k.text("Bankist", M + 10.5, 16.6);
      k.font("bold", 8.4);
      k.text(
        `Account Statement · ${account.owner} (@${account.username})`,
        M + W,
        14.5,
        { align: "right" }
      );
      k.font("normal", 7.4, C.soft);
      k.text(`${data.periodName} · ${range} · ${data.typeLabel}`, M + W, 19, { align: "right" });
      k.hline(23.5);
      return 29;
    };

    // ---------- table pieces ----------
    const tableHead = y => {
      k.font("bold", 6.6, C.soft);
      k.caps("Date", col.date, y);
      k.caps("Description", col.desc, y);
      k.caps("Type", col.type, y);
      k.caps("Money in", col.inR, y, { align: "right" });
      k.caps("Money out", col.outR, y, { align: "right" });
      if (showBalance) k.caps("Balance", col.balR, y, { align: "right" });
      k.hline(y + 2.6, C.ink, 0.45);
      return y + 2.6;
    };

    const noteRow = (y, label, amount, dateText = "") => {
      k.fill(C.panel, M, y, W, ROW_H);
      k.font("normal", 8.2, C.soft);
      if (dateText) k.text(dateText, col.date, y + 5.3);
      k.text(label, col.desc, y + 5.3);
      k.font("medium", 8.2, C.soft);
      k.text(money(amount), col.balR, y + 5.3, { align: "right" });
      k.hline(y + ROW_H, C.rowLine);
      return y + ROW_H;
    };

    const dataRow = (y, r, i, balance) => {
      if (i % 2) k.fill(C.zebra, M, y, W, ROW_H);
      const base = y + 5.3;
      k.font("normal", 8.4);
      k.text(dateFmt(r.date), col.date, base);
      k.text(k.fit(r.desc, col.descW), col.desc, base);
      k.pill(r.label, col.type, y + ROW_H / 2, TAG[r.type] ?? C.green);
      k.font("normal", 8.4, r.mov > 0 ? C.inText : C.outText);
      if (r.mov > 0) k.text(money(r.mov), col.inR, base, { align: "right" });
      else k.text(money(-r.mov), col.outR, base, { align: "right" });
      if (showBalance) {
        k.font("normal", 8.4);
        k.text(money(balance), col.balR, base, { align: "right" });
      }
      k.hline(y + ROW_H, C.rowLine);
      return y + ROW_H;
    };

    const totalsRow = (y, balance) => {
      k.hline(y, C.ink, 0.45);
      const base = y + 5.6;
      k.font("bold", 8.6);
      k.text("Totals for this period", col.desc, base);
      k.font("bold", 8.6, C.inText);
      k.text(money(moneyIn), col.inR, base, { align: "right" });
      k.font("bold", 8.6, C.outText);
      k.text(money(moneyOut), col.outR, base, { align: "right" });
      if (showBalance) {
        k.font("bold", 8.6);
        k.text(money(balance), col.balR, base, { align: "right" });
      }
      return y + ROW_H + 1;
    };

    // ---------- lay out pages ----------
    let page = 1;
    let y = tableHead(firstPageHeader() + 4);
    let balance = opening;

    if (showBalance) y = noteRow(y, "Opening balance", opening, dateFmt(data.from));

    // Room needed under a row: a "carried forward" row (+ "continued" note)
    const reserve = showBalance ? ROW_H + 5 : 5;

    rows.forEach((r, i) => {
      if (y + ROW_H + reserve > TABLE_BOTTOM) {
        if (showBalance) y = noteRow(y, `Balance carried forward to page ${page + 1}`, balance);
        k.font("normal", 7, C.faint);
        k.text("Continued on next page", M + W, y + 4.5, { align: "right" });

        doc.addPage();
        page++;
        y = tableHead(nextPageHeader() + 2);
        if (showBalance) y = noteRow(y, `Balance brought forward from page ${page - 1}`, balance);
      }
      balance += r.mov;
      y = dataRow(y, r, i, balance);
    });

    // Totals + end note may need a fresh page
    if (y + ROW_H + 18 > TABLE_BOTTOM + 8) {
      doc.addPage();
      page++;
      y = tableHead(nextPageHeader() + 2);
    }
    y = totalsRow(y, balance);
    k.font("medium", 7.4, C.soft);
    doc.setCharSpace(0.4);
    k.text("— END OF STATEMENT —", PAGE_W / 2, y + 7, { align: "center" });
    doc.setCharSpace(0);
    if (!showBalance) {
      k.font("normal", 7, C.faint);
      k.text(
        `Running balance is not shown because only “${data.typeLabel}” transactions are listed.`,
        PAGE_W / 2,
        y + 12,
        { align: "center" }
      );
    }

    // ---------- footers (now that we know the page count) ----------
    const total = doc.getNumberOfPages();
    for (let p = 1; p <= total; p++) {
      doc.setPage(p);
      k.hline(PAGE_H - 16, C.line);
      k.font("normal", 7, C.faint);
      k.text(
        "Bankist · Demo application · No real money involved. This is a computer-generated statement.",
        M,
        PAGE_H - 11
      );
      k.text(`Page ${p} of ${total}`, M + W, PAGE_H - 11, { align: "right" });
    }

    doc.setProperties({
      title: `Bankist statement — ${account.owner} — ${data.periodName}`,
      author: "Bankist",
      creator: "Bankist",
    });
    return doc;
  };

  window.BankistStatement = {
    // Builds the PDF and triggers the download. Returns the jsPDF document.
    async download(data) {
      await loadVendor();
      const doc = build(data);
      doc.save(data.fileName);
      return doc;
    },
  };
})();
