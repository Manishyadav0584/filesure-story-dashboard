# FileSure – Company Intelligence Dashboard

An interactive company intelligence dashboard that transforms company filing records into a clear, structured and understandable business story.

## Project Overview

This project presents a company intelligence dashboard for **Tarangini Packaging Private Limited** using fictional filing data.

Instead of displaying raw company records alone, the dashboard organizes financial information, company details, filing history and data-quality observations to help users understand the company's journey.

## Key Features

- **Company Overview:** Displays company profile, incorporation details and key business metrics.
- **Financial Analytics:** Visualizes revenue, profit and profit margins across financial years.
- **Year-wise Timeline:** Presents important financial developments and filing events.
- **Data Quality Checks:** Highlights duplicate records, missing filings, inconsistent units and unusual financial movements.
- **Filing Explorer:** Allows users to explore original filing records.
- **Revision Comparison:** Shows differences between multiple filings for the same financial year.
- **Responsive Interface:** Designed for a clean and accessible dashboard experience.

## Technology Stack

- React
- Vite
- JavaScript
- CSS
- Recharts
- Lucide React

## Project Structure

```text
filesure-story/
├── public/
│   └── filings.json
├── src/
│   ├── App.jsx
│   ├── App.css
│   ├── index.css
│   └── main.jsx
├── index.html
├── package.json
└── README.md
```

## Run Locally

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

### 2. Open the project folder

```bash
cd filesure-story
```

### 3. Install dependencies

```bash
npm install
```

### 4. Start the development server

```bash
npm run dev
```

Open the local URL shown in your terminal.

### 5. Create a production build

```bash
npm run build
```

## Data Handling and Quality

The dashboard uses fictional company filing records. It includes checks and observations for:

- Duplicate filing identifiers
- Missing financial-year records
- Multiple filings and revisions
- Financial values reported in different units
- Unusual year-on-year financial changes
- Filing chronology inconsistencies

Unusual patterns are presented as review signals, not as allegations of fraud or wrongdoing.

## Important Note

All company names, financial figures, directors and filing records used in this project are fictional and intended only for demonstration.

---

**Built as an AI Builder Intern take-home project for FileSure.**