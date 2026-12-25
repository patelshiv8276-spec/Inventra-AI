
# Inventra AI — System Architecture

```mermaid
flowchart TD
    A[Administrator / Staff] --> B[React Frontend]
    B --> C[Axios API Client]
    C --> D[FastAPI Backend]

    D --> E[Authentication and Authorization]
    E --> F[Business Logic]

    F --> G[SQLAlchemy ORM]
    G --> H[(PostgreSQL Database)]

    F --> I[Forecast Service]
    I --> J[Random Forest Model]
    I --> K[Historical Sales Data]

    L[ML Training Pipeline] --> J
    K --> L
```
