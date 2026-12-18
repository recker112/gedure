<style>
    @page {
        margin: 14mm 14mm 14mm 14mm;
    }

    * {
        box-sizing: border-box;
    }

    body {
        font-family: "DejaVu Sans", sans-serif;
        font-size: 9.5px;
        line-height: 1.4;
        color: #141B29;
        margin: 0;
        padding: 0;
    }

    .header-table {
        width: 100%;
        border-collapse: collapse;
        margin-bottom: 10px;
        border-bottom: 2px solid #1E44B8;
        padding-bottom: 8px;
    }

    .header-table td {
        vertical-align: middle;
        padding-bottom: 8px;
    }

    .header-logo {
        width: 62px;
        padding-right: 10px;
    }

    .header-logo img {
        width: 54px;
        height: auto;
        display: block;
    }

    .plantel-nombre {
        font-size: 13px;
        font-weight: bold;
        color: #141B29;
        letter-spacing: 0.2px;
    }

    .plantel-meta {
        font-size: 8px;
        color: #4A5568;
        margin-top: 2px;
    }

    .doc-badge {
        text-align: right;
        width: 185px;
    }

    .doc-title {
        font-size: 11px;
        font-weight: bold;
        color: #1E44B8;
        text-transform: uppercase;
        letter-spacing: 0.5px;
    }

    .doc-subtitle {
        font-size: 8.5px;
        color: #4A5568;
        margin-top: 2px;
    }

    .ficha {
        width: 100%;
        border-collapse: collapse;
        margin-bottom: 12px;
        border: 1px solid #CBD5E1;
        background: #F8FAFC;
    }

    .ficha td {
        padding: 5px 8px;
        border: 1px solid #E2E8F0;
        vertical-align: top;
    }

    .ficha-label {
        font-size: 7.5px;
        text-transform: uppercase;
        letter-spacing: 0.4px;
        color: #64748B;
        display: block;
        margin-bottom: 1px;
    }

    .ficha-value {
        font-size: 9.5px;
        font-weight: bold;
        color: #0F172A;
    }

    .section-title {
        font-size: 9px;
        font-weight: bold;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        color: #1E44B8;
        margin: 12px 0 5px 0;
    }

    table.grades {
        width: 100%;
        border-collapse: collapse;
        margin-bottom: 10px;
    }

    table.grades th {
        background: #1E44B8;
        color: #FFFFFF;
        font-size: 8px;
        font-weight: bold;
        text-transform: uppercase;
        letter-spacing: 0.3px;
        padding: 6px 5px;
        border: 1px solid #1E44B8;
        text-align: center;
    }

    table.grades th.left,
    table.grades td.left {
        text-align: left;
    }

    table.grades td {
        padding: 5px 5px;
        border: 1px solid #CBD5E1;
        text-align: center;
        vertical-align: middle;
    }

    table.grades tbody tr:nth-child(even) {
        background: #F8FAFC;
    }

    .nota-ok {
        color: #166534;
        font-weight: bold;
    }

    .nota-fail {
        color: #B91C1C;
        font-weight: bold;
    }

    .nota-muted {
        color: #94A3B8;
    }

    .badge-estado {
        display: inline-block;
        padding: 1px 5px;
        font-size: 7.5px;
        font-weight: bold;
        border-radius: 3px;
        text-transform: uppercase;
    }

    .badge-ok {
        background: #DCFCE7;
        color: #166534;
    }

    .badge-fail {
        background: #FEE2E2;
        color: #B91C1C;
    }

    .badge-neutral {
        background: #E2E8F0;
        color: #475569;
    }

    .resumen-strip {
        width: 100%;
        border-collapse: collapse;
        margin-bottom: 10px;
        border: 1px solid #CBD5E1;
    }

    .resumen-strip td {
        padding: 6px 8px;
        border: 1px solid #E2E8F0;
        text-align: center;
    }

    .resumen-num {
        font-size: 11px;
        font-weight: bold;
        color: #0F172A;
    }

    .box {
        border: 1px solid #CBD5E1;
        background: #FFFFFF;
        padding: 8px 10px;
        margin-bottom: 10px;
        page-break-inside: avoid;
    }

    .box-highlight {
        border: 1.5px solid #1E44B8;
        background: #F8FAFC;
    }

    .informe-item {
        margin-bottom: 6px;
        padding-bottom: 5px;
        border-bottom: 1px dashed #E2E8F0;
        page-break-inside: avoid;
    }

    .informe-item:last-child {
        margin-bottom: 0;
        padding-bottom: 0;
        border-bottom: none;
    }

    .informe-head {
        font-weight: bold;
        color: #0F172A;
        margin-bottom: 2px;
    }

    .literal-pill {
        display: inline-block;
        min-width: 18px;
        text-align: center;
        padding: 1px 5px;
        border-radius: 3px;
        background: #EFF6FF;
        border: 1px solid #1E44B8;
        color: #1E44B8;
        font-weight: bold;
        font-size: 8.5px;
    }

    .leyenda {
        width: 100%;
        border-collapse: collapse;
        margin-top: 6px;
        margin-bottom: 10px;
        font-size: 8px;
        color: #475569;
    }

    .leyenda td {
        padding: 3px 6px;
        border: 1px solid #E2E8F0;
    }

    .firmas-wrap {
        margin-top: 24px;
        page-break-inside: avoid;
    }

    .firmas-table {
        width: 100%;
        border-collapse: collapse;
    }

    .firmas-table td {
        width: 33.33%;
        text-align: center;
        vertical-align: bottom;
        padding: 0 10px;
    }

    .firma-linea {
        border-top: 1px solid #334155;
        padding-top: 4px;
        font-size: 8.5px;
        font-weight: bold;
        color: #0F172A;
    }

    .firma-cargo {
        font-size: 7.5px;
        color: #64748B;
    }

    .footer-meta {
        margin-top: 12px;
        padding-top: 6px;
        border-top: 1px solid #E2E8F0;
        font-size: 7.5px;
        color: #64748B;
        width: 100%;
    }

    .footer-meta td:last-child {
        text-align: right;
    }
</style>
