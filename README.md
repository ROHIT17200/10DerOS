# 10DerOS — Smart Tender Reader for Pump Teams

**10DerOS** is an AI assistant built for pump manufacturers and sales engineers. Instead of spending hours reading through hundreds of pages of tender documents, you can upload an entire tender folder at once and get a clean, ready-to-use summary in seconds.

---

## What 10DerOS Does for You

- **Reads Everything Together**: Upload PDFs (even scanned or rotated pages), Excel sheets, corrigenda (updates), and engineering drawings in one go.

- **Extracts Pump Selection Details**: Automatically finds flow rate, head, pressure, speed, liquid properties, materials, motor power, and approved brands—and converts all units into standard engineering units (`m³/hr`, `m`, `bar`).

- **Catches Updates & Traps**: Automatically applies the latest corrigendum changes and warns you about old/existing pumps that are only listed for reference so you don't accidentally quote them.

- **Highlights Commercial Risks**: Flags critical bid conditions that could disqualify your bid (such as site visit certificates, EMD/security deposits, turnover rules, and efficiency penalties).

- **Never Guesses**: If a detail is missing from the tender documents, 10DerOS clearly marks it as **NOT STATED** instead of making up numbers.

---

## Who Can See Which Reports? (Accounts & Privacy)

When you open the app, you have two ways to sign in:

| Account Type | How to Open | What You Will See |
| :--- | :--- | :--- |
| **Demo Sales Engineer** | Click **Launch Demo Sales Engineer** (no sign-up needed) | Opens a shared **Demo Workspace** with a sample tender report already loaded so you can explore right away. Any tenders uploaded in Demo mode are visible to anyone using the Demo account. |
| **Private Account** | Click **Create Account** or **Sign In** with your email and password | **100% Private to You.** You only see the tender reports you uploaded under your own account. Other users and Demo users cannot see your reports. |

---

## How to Use 10DerOS (Step-by-Step)

### Step 1: Sign In
Open the app and either click **Launch Demo Sales Engineer** to try it immediately, or create your own private account using your name, work email, and password.

### Step 2: Upload Your Tender Pack
1. Drag and drop **all files of one tender together** (PDFs, Excel files, and drawing images) into the upload box.
2. *(Optional)* Give your tender pack a custom name, or leave it blank to let the AI detect the tender number automatically.
3. *(Optional)* If you want to use your own Gemini AI key or pick a different AI speed/model, click **AI Model & API Key Options**.
4. Click **Extract Tender Requirements** and wait while the live progress screen reads and organizes your files.

### Step 3: Read Your Report
Your finished report is organized into **4 easy-to-read tabs**:

1. **Part A · Pumps**:
   - **Quick Matrix Table**: A side-by-side summary of every pump in the tender. Click **Inspect** on any row to jump to its full details.
   - **Pump Datasheets**: Each pump has its own card showing Flow, Head, Power, Speed, Liquid Details, Materials, Motor Specs, Standards, Approved Makes, and any Corrigendum updates.
2. **Part B · Non-Technical Conditions**:
   - Lists deadlines, EMD, eligibility criteria, payment terms, and penalties.
   - Use the **Critical / Important / Routine** buttons or the search bar to find specific rules fast.
3. **Discrepancies & Traps**:
   - Shows warnings when two documents disagree, when a BOQ sheet is outdated, or when old pumps are listed only for dismantling.
4. **Allied Non-Pump Scope & Files**:
   - Keeps cranes, valves, pipes, tanks, and electrical panels separate from your pump list, and shows a summary of every file you uploaded.

---

## Output & Download Formats

You can view or share every report in **4 formats**:

1. **Interactive Web Report** — View, search, and filter all pump and commercial details directly in your browser.
2. **Excel File (`.xlsx`)** — Download a clean, multi-sheet Excel workbook ready for your estimation and pump selection team.
3. **Data File (`.json`)** — Download structured data if your team wants to connect it to internal software.
4. **Printable PDF Report** — Click **Print / PDF** to save a cleanly formatted PDF report that mirrors the on-screen design *(tip: turn on "Background graphics" in your print window for the best look)*.

---

## Technologies Used

- **Next.js & React (TypeScript)** — Powers the fast web interface, navigation, and dashboard screens.
- **Tailwind CSS & Lucide Icons** — Provides the clean, modern visual design, animations, and printable PDF layout.
- **Google Gemini AI** — Reads PDFs, scanned drawings, and tender documents to extract pump and commercial details.
- **MongoDB Atlas** *(with local file fallback)* — Securely stores user accounts and processed tender reports.
- **Excel Parser & Exporter (SheetJS)** — Reads uploaded Excel BOQs/lab reports and generates downloadable `.xlsx` workbooks.
- **Secure Login (`bcryptjs` & `jose`)** — Keeps passwords encrypted and private accounts isolated from one another.