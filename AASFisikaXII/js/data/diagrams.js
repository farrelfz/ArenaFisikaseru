// ==========================================================================
// AAS FISIKA XII - DIAGRAM TEKNIS (KEMAGNETAN & INDUKSI EM, ARUS AC)
// HANYA BERISI DIAGRAM YANG DIPAKAI OLEH BANK SOAL (SAAT INI: Q10)
// ==========================================================================

// Q10 - Grafik fluks magnetik Φ (mWb) terhadap waktu t (s)
const SVG_FLUX_GRAPH = `<svg viewBox="0 0 340 200" class="w-full max-w-md h-44 bg-slate-50 rounded-lg border border-slate-200 p-1">
    <!-- Grid putus-putus -->
    <g stroke="#cbd5e1" stroke-width="1" stroke-dasharray="2,3">
        <line x1="60" y1="40" x2="320" y2="40"/>
        <line x1="60" y1="95" x2="320" y2="95"/>
        <line x1="60" y1="150" x2="320" y2="150"/>
        <line x1="140" y1="20" x2="140" y2="150"/>
        <line x1="260" y1="20" x2="260" y2="150"/>
        <line x1="300" y1="20" x2="300" y2="150"/>
    </g>

    <!-- Garis bantu putus-putus dari titik (0,2; 40) dan (0,5; 40) -->
    <g stroke="#475569" stroke-width="1" stroke-dasharray="4,3">
        <line x1="60" y1="40" x2="140" y2="40"/>
        <line x1="140" y1="40" x2="140" y2="160"/>
        <line x1="260" y1="40" x2="260" y2="160"/>
    </g>

    <!-- Sumbu -->
    <line x1="60" y1="20" x2="60" y2="160" stroke="#0f172a" stroke-width="1.5"/>
    <line x1="50" y1="160" x2="322" y2="160" stroke="#0f172a" stroke-width="1.5"/>

    <!-- Tick sumbu-y -->
    <g stroke="#0f172a" stroke-width="1">
        <line x1="56" y1="40" x2="60" y2="40"/>
        <line x1="56" y1="95" x2="60" y2="95"/>
        <line x1="56" y1="150" x2="60" y2="150"/>
    </g>
    <!-- Tick sumbu-x -->
    <g stroke="#0f172a" stroke-width="1">
        <line x1="140" y1="160" x2="140" y2="164"/>
        <line x1="260" y1="160" x2="260" y2="164"/>
        <line x1="300" y1="160" x2="300" y2="164"/>
    </g>

    <!-- Label tick sumbu-y -->
    <g fill="#0f172a" font-size="11" font-family="'JetBrains Mono', monospace" text-anchor="end">
        <text x="51" y="44">40</text>
        <text x="51" y="99">20</text>
        <text x="51" y="154">0</text>
    </g>
    <!-- Label tick sumbu-x -->
    <g fill="#0f172a" font-size="11" font-family="'JetBrains Mono', monospace" text-anchor="middle">
        <text x="60" y="176">0</text>
        <text x="140" y="176">0,2</text>
        <text x="260" y="176">0,5</text>
        <text x="300" y="176">0,6</text>
    </g>

    <!-- Judul sumbu -->
    <text x="14" y="90" fill="#0f172a" font-size="12" font-weight="700" font-family="'JetBrains Mono', monospace" text-anchor="middle" transform="rotate(-90 14 90)">Φ (mWb)</text>
    <text x="190" y="194" fill="#0f172a" font-size="12" font-weight="700" font-family="'JetBrains Mono', monospace" text-anchor="middle">t (s)</text>

    <!-- Kurva Φ–t: (0; 0) → (0,2; 40) → (0,5; 40) → (0,6; 0) -->
    <polyline points="60,150 140,40 260,40 300,150" fill="none" stroke="#1e3a5f" stroke-width="2.5" stroke-linejoin="round"/>
    <g fill="#1e3a5f">
        <circle cx="60" cy="150" r="4"/>
        <circle cx="140" cy="40" r="4"/>
        <circle cx="260" cy="40" r="4"/>
        <circle cx="300" cy="150" r="4"/>
    </g>
</svg>`;

if (typeof module !== "undefined") {
    module.exports = { SVG_FLUX_GRAPH };
}
