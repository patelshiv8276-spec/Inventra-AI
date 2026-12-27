## Live Deployment

- [Live Application](https://inventra-ai-green.vercel.app/)
- [Backend API](https://inventra-ai-backend.onrender.com/)
- [API Documentation](https://inventra-ai-backend.onrender.com/docs)

### Deployment Architecture

- Frontend: Vercel
- Backend: Render
- Database: Neon PostgreSQL
- Machine Learning: Scikit-learn Random Forest

The application uses synthetic demonstration data.
Authentication is required to access inventory management features.
Free-tier hosting may experience cold-start delays.

# Inventra AI — Smart Inventory Management System

Inventra AI is a full-stack inventory management application that integrates machine learning demand forecasting, inventory tracking, sales analytics, and role-based access control into a centralized business management platform.

## Project Overview


Traditional inventory management systems primarily track existing stock. Inventra AI extends this functionality by using machine learning to forecast future product demand, identify potential stock shortages, and generate restocking recommendations.

The application demonstrates the integration of software engineering, database management, machine learning, and interactive data visualization.

## Application Screenshots

### Dashboard

![Dashboard](docs/screenshots/dashboard.png)

### Product Management

![Products](docs/screenshots/products.png)

### AI Demand Forecasting

![AI Forecast](docs/screenshots/forecast.png)

### Business Analytics

![Reports](docs/screenshots/reports.png)

### Inventory Transaction History

![Transactions](docs/screenshots/transactions.png)

### User Activity Logs

![Activity Logs](docs/screenshots/activity-logs.png)


## Key Features

- Interactive inventory dashboard
- Product and stock management
- Sales recording and revenue tracking
- Low-stock and out-of-stock alerts
- Machine learning demand forecasting
- Automated restocking recommendations
- Business analytics and CSV exports
- JWT-based authentication
- Administrator and staff permissions
- Inventory transaction history
- User activity logging
- Automated backend testing

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript |
| Backend | Python, FastAPI |
| Database | PostgreSQL, SQLAlchemy |
| Machine Learning | Scikit-learn, Random Forest |
| Data Processing | Pandas, NumPy |
| Visualization | Recharts, Matplotlib, Seaborn |
| Authentication | JWT, Argon2 |
| Testing | Pytest, HTTPX |
| Version Control | Git, GitHub |

## Application Modules

| Module | Description |
|---|---|
| Dashboard | Inventory statistics and business performance |
| Products | Product creation, stock updates, and archiving |
| Sales | Sales recording and revenue monitoring |
| Stock Alerts | Low-stock and out-of-stock notifications |
| AI Forecast | Demand forecasting and restocking recommendations |
| Reports | Business analytics and CSV exports |
| Transactions | Historical inventory movements |
| Activity Logs | Recorded user actions |
| Settings | Local application preferences |
| User Management | Administrator-controlled staff accounts |

## Machine Learning Pipeline

The forecasting system uses three years of synthetic historical sales data.

- Historical sales records: 15,330
- Processed training records: 14,910
- Supported products: 14
- Input features: 17
- Selected model: Random Forest Regressor
- Forecast horizons: 7, 14, 30, 60, and 90 days

### Feature Engineering

The model incorporates:

- Product and category identifiers
- Product prices
- Calendar and seasonal features
- Weekend and holiday-season indicators
- Historical demand lag features
- Rolling averages
- Rolling standard deviation

### Model Selection

Multiple forecasting approaches were evaluated, including Linear Regression, Ridge Regression, Random Forest, Gradient Boosting, and a Moving Average baseline.

Random Forest was selected based on average multi-horizon validation RMSE.

### Experimental Results

| Forecast Horizon | Random Forest RMSE | Moving Average RMSE |
|---|---:|---:|
| 7 days | 3.1884 | 3.4205 |
| 14 days | 3.5929 | 3.8278 |
| 30 days | 3.4149 | 3.6744 |
| 60 days | 3.3526 | 3.6057 |
| 90 days | 3.5288 | 3.7610 |

Random Forest achieved approximately 6–7% lower RMSE than the Moving Average baseline across the evaluated forecasting horizons.

These results are based on synthetic data and experimental chronological evaluation. They do not establish real-world forecasting accuracy.

## Security Features

- Argon2 password hashing
- JWT access tokens with expiration
- Protected API endpoints
- Role-based authorization
- Disabled public registration by default
- Environment-based secret configuration
- Input validation using Pydantic
- Inventory transaction logging
- Administrator-only activity logs
- Database transaction management

## Project Structure

```text
Inventra_AI/
├── backend/
│   ├── api.py
│   ├── auth.py
│   ├── crud.py
│   ├── database.py
│   ├── models.py
│   ├── schemas.py
│   ├── security.py
│   └── forecast_service.py
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   └── services/
│   └── package.json
├── ml/
├── data/
├── models/
├── tests/
├── .env.example
├── .gitignore
├── requirements.txt
├── requirements-dev.txt
└── README.md
```

## Local Installation

### Prerequisites

- Python 3.14
- Node.js and npm
- PostgreSQL
- Git

### 1. Create a Python Virtual Environment

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env`.

Configure the PostgreSQL connection and generate a secure JWT secret:

```powershell
python -c "import secrets; print(secrets.token_hex(32))"
```

Keep all credentials private.

### 3. Initialize the Database

Create a PostgreSQL database named `inventra_db`, then run:

```powershell
python -m backend.init_db
python -m backend.seed_db
python -m backend.create_admin
```

### 4. Start the Backend

```powershell
python -m uvicorn backend.api:app --reload
```

Backend: http://127.0.0.1:8000

API documentation: http://127.0.0.1:8000/docs

### 5. Start the Frontend

Copy `frontend/.env.example` to `frontend/.env`.

```powershell
cd frontend
npm install
npm run dev
```

Frontend: http://localhost:5173

## Automated Testing

Install development dependencies:

```powershell
pip install -r requirements-dev.txt
```

Run the tests:

```powershell
python -m pytest tests -v
```

Generate a coverage report:

```powershell
python -m pytest tests --cov=backend --cov-report=html
```

The initial automated test suite contains 