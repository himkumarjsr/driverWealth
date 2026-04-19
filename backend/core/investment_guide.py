"""
Country-specific investment recommendations for gig workers (SG / ID).
Educational only — not financial advice.
"""

SINGAPORE_OPTIONS = [
    {
        "name": "Singapore Savings Bonds (SSB)",
        "type": "Government Bond",
        "min_investment": 500,
        "currency": "SGD",
        "annual_return": "~3.0-3.5%",
        "return_numeric": 3.25,
        "risk": "Zero",
        "liquidity": "Redeem any month — no penalty",
        "who_for": "Everyone — best for emergency + extra savings",
        "how_to_start": "Apply via DBS/OCBC/UOB iBanking or ATM every 1st of month",
        "tax": "Interest tax-free",
        "highlight": True,
        "badge": "🏆 Best for Grab drivers",
    },
    {
        "name": "CPF SA Top-Up",
        "type": "Government Retirement Fund",
        "min_investment": 1,
        "currency": "SGD",
        "annual_return": "4.0% guaranteed",
        "return_numeric": 4.0,
        "risk": "Zero",
        "liquidity": "Locked until age 55 — long-term only",
        "who_for": "Drivers planning 10+ years ahead. Tax relief benefit.",
        "how_to_start": "Log in to CPF website → Top Up → SA account",
        "tax": "Up to SGD 8,000 relief per year",
        "highlight": True,
        "badge": "🔒 Best long-term return in Singapore",
    },
    {
        "name": "Treasury Bills (T-bills)",
        "type": "Government Short-Term Bond",
        "min_investment": 1000,
        "currency": "SGD",
        "annual_return": "~3.5-3.8%",
        "return_numeric": 3.65,
        "risk": "Zero",
        "liquidity": "6-month or 1-year lock-in",
        "who_for": "Savings you won't need for 6-12 months",
        "how_to_start": "Apply via DBS/OCBC/UOB iBanking — auction every 2 weeks",
        "tax": "Interest tax-free",
        "highlight": False,
        "badge": "⚡ Higher than SSB, short lock-in",
    },
    {
        "name": "StashAway Simple (Cash management)",
        "type": "Cash Management / Robo-advisor",
        "min_investment": 0,
        "currency": "SGD",
        "annual_return": "~3.3-3.6% projected",
        "return_numeric": 3.4,
        "risk": "Very Low",
        "liquidity": "Withdraw any time, next business day",
        "who_for": "Emergency fund storage — better than savings account",
        "how_to_start": "Download StashAway app → Simple portfolio → deposit",
        "tax": "Gains may be taxable — consult StashAway",
        "highlight": False,
        "badge": "💧 Most flexible — like a high-yield savings",
    },
    {
        "name": "Endowus Cash Smart",
        "type": "Cash Management Fund",
        "min_investment": 1000,
        "currency": "SGD",
        "annual_return": "~3.2-3.5% projected",
        "return_numeric": 3.35,
        "risk": "Very Low",
        "liquidity": "Withdraw in 2-3 business days",
        "who_for": "Larger savings — better than fixed deposit",
        "how_to_start": "endowus.com → Cash Smart → link bank account",
        "tax": "Platform fee: 0.25%/year",
        "highlight": False,
        "badge": "🏦 Good for SGD 5,000+",
    },
]

INDONESIA_OPTIONS = [
    {
        "name": "ORI / SBR (Obligasi Ritel Indonesia)",
        "type": "Obligasi Pemerintah",
        "min_investment": 1000000,
        "currency": "IDR",
        "annual_return": "~6.25-6.75%",
        "return_numeric": 6.5,
        "risk": "Nol — dijamin pemerintah",
        "liquidity": "Bisa dijual di pasar sekunder, atau tahan sampai jatuh tempo (2-3 tahun)",
        "who_for": "Semua orang — imbal hasil terbaik dengan jaminan pemerintah",
        "how_to_start": "Beli via BRI/BCA/Mandiri internet banking saat masa penawaran (OJK umumkan jadwal)",
        "tax": "Pajak bunga 10% (sudah dipotong otomatis)",
        "highlight": True,
        "badge": "🏆 Terbaik untuk pengemudi Grab",
    },
    {
        "name": "Deposito BCA / BRI / Mandiri",
        "type": "Deposito Bank",
        "min_investment": 8000000,
        "currency": "IDR",
        "annual_return": "~4.25-4.75%",
        "return_numeric": 4.5,
        "risk": "Sangat Rendah — dijamin LPS sampai IDR 2 miliar",
        "liquidity": "Lock 1-12 bulan. Pencairan awal kena penalti.",
        "who_for": "Dana yang tidak dipakai 3-12 bulan",
        "how_to_start": "Kunjungi cabang BCA/BRI/Mandiri atau via internet banking",
        "tax": "Pajak bunga 20%",
        "highlight": False,
        "badge": "🏦 Aman, bunga tetap, dijamin LPS",
    },
    {
        "name": "Reksa Dana Pasar Uang (Bibit / Bareksa)",
        "type": "Reksa Dana OJK",
        "min_investment": 10000,
        "currency": "IDR",
        "annual_return": "~4.5-5.5% historis",
        "return_numeric": 5.0,
        "risk": "Rendah",
        "liquidity": "Cairkan kapan saja — 1-2 hari kerja",
        "who_for": "Dana darurat — lebih baik dari tabungan biasa",
        "how_to_start": "Download Bibit atau Bareksa → pilih reksa dana pasar uang → transfer dari BCA/BRI",
        "tax": "Tidak ada pajak untuk reksa dana pasar uang",
        "highlight": True,
        "badge": "💧 Paling fleksibel — cocok untuk dana darurat",
    },
    {
        "name": "BPJS Ketenagakerjaan (JHT + JKK)",
        "type": "Jaminan Sosial",
        "min_investment": 16800,
        "currency": "IDR",
        "annual_return": "~3.5-4% (JHT) + perlindungan kecelakaan kerja",
        "return_numeric": 3.75,
        "risk": "Nol — program pemerintah",
        "liquidity": "JHT bisa dicairkan sebagian atau saat berhenti kerja",
        "who_for": "Semua pengemudi gig — wajib untuk perlindungan kecelakaan",
        "how_to_start": "Daftar di bpjsketenagakerjaan.go.id → Bukan Penerima Upah (BPU)",
        "tax": "Bebas pajak",
        "highlight": True,
        "badge": "🔰 Wajib — perlindungan kecelakaan kerja IDR 16rb/bulan",
    },
    {
        "name": "SBN Tabungan (ST) — Sukuk Tabungan",
        "type": "Sukuk Pemerintah (Syariah)",
        "min_investment": 1000000,
        "currency": "IDR",
        "annual_return": "~6.0-6.5% (floating, minimal lebih tinggi dari deposito)",
        "return_numeric": 6.25,
        "risk": "Nol — dijamin pemerintah",
        "liquidity": "Early redemption setelah 1 tahun",
        "who_for": "Driver yang ingin produk syariah dengan imbal hasil tinggi",
        "how_to_start": "Beli via BRI Syariah, BSI, atau bank syariah lain saat masa penawaran",
        "tax": "Pajak kupon 10%",
        "highlight": False,
        "badge": "☪️ Pilihan syariah terbaik",
    },
]


def get_investment_guide(
    country: str,
    health_score: int,
    monthly_surplus: float,
    savings: float,
    em_target: float,
    currency: str,
) -> dict:
    options = SINGAPORE_OPTIONS if country == "SG" else INDONESIA_OPTIONS

    em_complete = savings >= em_target if em_target > 0 else False
    invest_ready = health_score >= 70 and em_complete

    threshold = max(monthly_surplus * 0.3, 0)
    affordable = [opt for opt in options if opt["min_investment"] <= threshold or opt["min_investment"] == 0]

    affordable.sort(key=lambda x: (-int(x["highlight"]), -x["return_numeric"]))

    pct_done = round(savings / em_target * 100) if em_target else 0

    return {
        "invest_ready": invest_ready,
        "health_score": health_score,
        "monthly_surplus": monthly_surplus,
        "currency": currency,
        "unlock_message": (
            None
            if invest_ready
            else (
                f"Complete your emergency fund first. "
                f"You need {currency} {max(0, em_target - savings):,.0f} more "
                f"({pct_done}% done). "
                f"Once done and score reaches 70, investment options unlock."
            )
        ),
        "options": affordable[:4] if invest_ready else affordable[:2],
        "top_pick": affordable[0] if affordable else None,
        "disclaimer": (
            "Returns shown are estimates based on current market conditions. "
            "Past performance does not guarantee future results. "
            "This is educational information, not financial advice."
            if country == "SG"
            else (
                "Imbal hasil yang ditampilkan adalah perkiraan berdasarkan kondisi pasar saat ini. "
                "Kinerja masa lalu tidak menjamin hasil masa depan. "
                "Ini adalah informasi edukatif, bukan saran keuangan."
            )
        ),
    }
