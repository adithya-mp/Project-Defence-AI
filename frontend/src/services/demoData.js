// Demo Project Mock Data definitions
export const demoProject = {
  id: "demo-project",
  user_id: 1,
  repo_url: "https://github.com/demo/ecommerce-microservices",
  repo_owner: "demo",
  repo_name: "ecommerce-microservices",
  project_name: "E-Commerce Microservices Platform",
  description: "A distributed, highly available microservices-based e-commerce platform built with Spring Boot, Spring Cloud, React, PostgreSQL, and Kafka.",
  tech_stack: "Java, Spring Boot, Spring Cloud, React, PostgreSQL, Kafka, Docker",
  main_branch: "main",
  created_at: "2026-06-12T10:00:00Z",
  readme_content: `# E-Commerce Microservices Platform

A distributed, highly available microservices-based e-commerce platform built with Spring Boot, Spring Cloud, React, PostgreSQL, and Kafka.

## Architecture Overview

\`\`\`
                          [ React Frontend Client ]
                                     │ (HTTP/REST)
                                     ▼
                        [ Spring Cloud API Gateway ]
                         (Port: 8080 - Routing & Auth)
                                     │
             ┌───────────────────────┼───────────────────────┐
             ▼                       ▼                       ▼
      [ Product Service ]     [ Order Service ]     [ Inventory Service ]
      (Port: 8081 - PG/Redis) (Port: 8082 - Postgres) (Port: 8083 - Postgres)
             │                       │                       │
             └──────────────┬────────┴───────────────────────┘
                            ▼ (Pub/Sub Event Bus)
                     [ Apache Kafka Broker ]
\`\`\`

## Core Services

- **Registry Server (Eureka)**: Service registration and discovery.
- **API Gateway (Spring Cloud Gateway)**: Central entry point, filters JWT tokens, routes traffic.
- **Product Catalog Service**: Manages items with Redis caching.
- **Order Service**: Process shopping cart checkouts.
- **Inventory Service**: Coordinates warehouse stock levels.
`,
  files: [
    { id: 1, file_path: "pom.xml", file_type: "xml", importance_score: 8, reason: "Root build configuration and dependencies catalog." },
    { id: 2, file_path: "registry-service/src/main/resources/application.yml", file_type: "yml", importance_score: 9, reason: "Eureka registry and discovery configuration." },
    { id: 3, file_path: "gateway-service/src/main/java/com/demo/gateway/GatewayApplication.java", file_type: "java", importance_score: 9, reason: "Spring Cloud API Gateway routing filters and security configuration." },
    { id: 4, file_path: "product-service/src/main/java/com/demo/product/controller/ProductController.java", file_type: "java", importance_score: 8, reason: "Product retrieval REST endpoints and Redis caching layer." },
    { id: 5, file_path: "order-service/src/main/java/com/demo/order/service/OrderService.java", file_type: "java", importance_score: 10, reason: "Core order processing logic, database transactions, and Kafka event generation." },
    { id: 6, file_path: "frontend/src/App.js", file_type: "js", importance_score: 7, reason: "React application entry point and route protection configuration." }
  ],
  analysis: {
    id: 1,
    project_id: "demo-project",
    overview: "The E-Commerce Microservices Platform is a highly scalable distributed application consisting of independent microservices (Product, Order, Inventory, Gateway, Discovery) that collaborate to provide online shopping features.",
    problem_statement: "Monolithic e-commerce applications struggle with scaling during high-traffic events, have single points of failure, and make independent module deployment difficult for agile engineering teams.",
    solution_overview: "A containerized microservices architecture with Spring Boot. It splits business components into individual services, routing all traffic through Spring Cloud Gateway and keeping configuration centralized via a Discovery Server.",
    target_users: "Online retail shoppers looking for a responsive browsing experience, and business administrators managing product catalogs and inventory.",
    main_features: "- Product catalog browsing with high performance caching\\n- Asynchronous shopping cart checkouts\\n- Real-time inventory deduction and order event publishing via Apache Kafka\\n- Distributed tracing and system metrics logging",
    tech_stack_explanation: "Java and Spring Boot were chosen for enterprise-grade backend reliability. PostgreSQL is used for transactional order processing, Redis handles temporary caching of products, Kafka handles asynchronous order communication, and React powers the responsive SPA dashboard.",
    architecture_explanation: "The architecture follows a Microservices pattern. The client requests hit the Spring Cloud Gateway, which performs routing, load balancing, and token verification. The gateway forwards requests to Eureka-registered services. Inter-service sync communication uses OpenFeign, while async communication is handled via Kafka event topics.",
    frontend_explanation: "A single-page React application using Tailwind CSS. State management is implemented using React Context. Routes are protected based on JWT roles stored in HTTP-only cookies.",
    backend_explanation: "Each microservice runs as an independent Spring Boot application. They register with Eureka on startup and fetch configurations. Endpoints use standard Spring Web REST annotations, with centralized error handling using GlobalExceptionHandlers.",
    database_explanation: "PostgreSQL databases are isolated per-service to maintain service boundaries (Database-per-Service pattern). Liquibase is utilized for automated schema migrations.",
    api_flow_explanation: "When a shopper clicks 'Place Order', a POST request is sent to /orders at the Gateway. The gateway forwards the request to the Order Service. The Order Service saves the order with 'PENDING' status, fires an 'OrderCreatedEvent' to Kafka, and returns the order details. The Inventory Service listens to this topic, validates the stock, deducts inventory, and publishes an 'InventoryAllocatedEvent' back to Kafka.",
    limitations: "Currently, there is no integrated payment gateway webhook, and the system relies on manual inventory reconciliation if order failures occur.",
    future_scope: "Integrate Stripe for payment processing, deploy the services on Kubernetes with Helm charts, and add Elasticsearch for catalog keyword searches.",
    created_at: "2026-06-12T10:00:00Z"
  }
};

export const demoExplanations = [
  {
    id: 1,
    project_id: "demo-project",
    file_path: "pom.xml",
    file_purpose: "Root project build description and dependency catalog.",
    importance_reason: "Root build configuration and dependencies catalog.",
    explanation: "This Maven POM (Project Object Model) file manages dependencies, plugins, and modules for the multi-module Spring Boot project. It imports Spring Cloud dependencies (e.g. Eureka Client, Gateway, OpenFeign) and configures Maven plugin parameters for building services into Docker containers.",
    presentation_script: "Here, we see the root pom.xml file. This is the Maven configuration that coordinates all dependencies, versions, and build scripts across all microservices, ensuring consistent library use.",
    viva_questions: "Q: Why use a multi-module Maven structure?\\nA: It centralizes dependency version management and builds all microservices from a single repository root.",
    explanation_order: 1,
    created_at: "2026-06-12T10:00:00Z"
  },
  {
    id: 2,
    project_id: "demo-project",
    file_path: "registry-service/src/main/resources/application.yml",
    file_purpose: "Eureka discovery server parameters configuration.",
    importance_reason: "Eureka registry and discovery configuration.",
    explanation: "This file configures the Eureka Registry server. It disables client-mode behaviors (fetch-registry: false, register-with-eureka: false) since this instance IS the registry itself. It also establishes the server port (8761) and self-preservation flags.",
    presentation_script: "Next is the Eureka discovery server's config. It opens port 8761 and instructs Eureka not to register with itself. All microservices query this registry to locate sibling services dynamically.",
    viva_questions: "Q: What is Eureka self-preservation?\\nA: A feature where Eureka stops evicting expired service instances if a network failure causes a high percentage of heartbeats to fail, preventing routing outages.",
    explanation_order: 2,
    created_at: "2026-06-12T10:00:00Z"
  },
  {
    id: 3,
    project_id: "demo-project",
    file_path: "gateway-service/src/main/java/com/demo/gateway/GatewayApplication.java",
    file_purpose: "Spring Cloud API Gateway routing and security entry point.",
    importance_reason: "Spring Cloud API Gateway routing filters and security configuration.",
    explanation: "This is the main entry class of the Gateway Service. It defines custom route predicates to proxy request URIs starting with /products, /orders, and /inventory to their respective service endpoints registered on Eureka. It also configures JWT filter beans.",
    presentation_script: "Here is our API Gateway entry point. It handles request authentication via a custom JWT validation filter and routes incoming requests dynamically using load balancers.",
    viva_questions: "Q: What is the benefit of an API Gateway?\\nA: It centralizes cross-cutting concerns like security, rate limiting, and routing, avoiding CORS issues and securing internal ports.",
    explanation_order: 3,
    created_at: "2026-06-12T10:00:00Z"
  },
  {
    id: 4,
    project_id: "demo-project",
    file_path: "product-service/src/main/java/com/demo/product/controller/ProductController.java",
    file_purpose: "REST API controller managing the catalog of products.",
    importance_reason: "Product retrieval REST endpoints and Redis caching layer.",
    explanation: "Exposes REST endpoints (/products, /products/{id}) to query catalog items. It injects a RedisTemplate client to perform Cache-Aside read operations, returning cached products before hitting the PostgreSQL database to improve query speed.",
    presentation_script: "Moving to ProductController, this handles product listings. It checks Redis cache first. If a product is not found in cache, it retrieves it from the PostgreSQL database and writes it to Redis.",
    viva_questions: "Q: Explain the cache-aside strategy.\\nA: The application queries the cache first. On a cache miss, it reads from the database, writes the result to the cache, and returns the response.",
    explanation_order: 4,
    created_at: "2026-06-12T10:00:00Z"
  },
  {
    id: 5,
    project_id: "demo-project",
    file_path: "order-service/src/main/java/com/demo/order/service/OrderService.java",
    file_purpose: "Service class implementing database order transactions and event messaging.",
    importance_reason: "Core order processing logic, database transactions, and Kafka event generation.",
    explanation: "Performs transactional shopping cart checkouts. The createOrder method creates an Order entity in the database with status PENDING, and sends an OrderCreatedEvent containing cart details to Apache Kafka to trigger inventory verification.",
    presentation_script: "This is OrderService, the heart of our transactional checkout. When a checkout starts, we insert an order record and publish a message to the Kafka event broker.",
    viva_questions: "Q: Why use Kafka for inventory checks instead of REST calls?\\nA: Async messaging decouples the services. If the Inventory service goes down, the message remains in the queue and order processing is not blocked.",
    explanation_order: 5,
    created_at: "2026-06-12T10:00:00Z"
  },
  {
    id: 6,
    project_id: "demo-project",
    file_path: "frontend/src/App.js",
    file_purpose: "React entry point and client-side routing configuration.",
    importance_reason: "React application entry point and route protection configuration.",
    explanation: "Defines client routing for the SPA. It wraps pages with a custom ProtectedRoute component, ensuring unauthorized users are redirected to login and validates their session JWT.",
    presentation_script: "Finally, on the frontend, App.js configures the route routes. It uses React Router and secures student dashboards behind role-based route guard components.",
    viva_questions: "Q: How does ProtectedRoute work?\\nA: It checks authentication context. If not logged in, it redirects to the login path while caching the referrer url.",
    explanation_order: 6,
    created_at: "2026-06-12T10:00:00Z"
  }
];

export const demoQuestions = [
  {
    id: 1,
    project_id: "demo-project",
    question: "What is the primary benefit of the Microservices architecture used in this project?",
    ideal_answer: "The primary benefits are horizontal scalability (scaling the Order Service independently from the Product Catalog), fault isolation (a crash in the Inventory Service doesn't bring down the Product browsing catalog), and deployment flexibility.",
    category: "Architecture & Scalability",
    difficulty: "easy",
    reason: "Verifies basic understanding of microservices patterns.",
    follow_up_question: "How do microservices communicate synchronously?",
    is_learned: false,
    created_at: "2026-06-12T10:00:00Z"
  },
  {
    id: 2,
    project_id: "demo-project",
    question: "How does the API Gateway handle authentication and route protection?",
    ideal_answer: "The Spring Cloud API Gateway acts as a central proxy. It intercepts all incoming requests, extracts the JWT bearer token from the Authorization header, validates its signature and expiration using a signing key, and injects user roles into headers before proxying requests to downstream services.",
    category: "Security & Authentication",
    difficulty: "medium",
    reason: "Assesses security integration awareness at the entry gateway.",
    follow_up_question: "What happens if a token is expired?",
    is_learned: false,
    created_at: "2026-06-12T10:00:00Z"
  },
  {
    id: 3,
    project_id: "demo-project",
    question: "Explain the Saga Pattern and how you handle distributed transactions across services.",
    ideal_answer: "Since order and inventory have separate databases, we cannot use database-level ACID transactions. We implement a choreography-based Saga using Kafka. The Order Service publishes an OrderCreated event. The Inventory Service listens, attempts to reserve stock, and publishes either InventoryAllocated or InventoryFailed events. If failed, Order Service performs compensating actions (setting status to CANCELLED).",
    category: "Databases & Transactions",
    difficulty: "hard",
    reason: "Checks understanding of complex distributed transaction handling.",
    follow_up_question: "How do you avoid duplicate processing if Kafka resends a message?",
    is_learned: false,
    created_at: "2026-06-12T10:00:00Z"
  },
  {
    id: 4,
    project_id: "demo-project",
    question: "Why did you select Apache Kafka as the event broker instead of RabbitMQ?",
    ideal_answer: "Kafka is selected because of its high throughput, commit-log persistence, and message replay capabilities. Kafka allows multiple consumer groups to read the same event stream from disk at their own pace, which is ideal for inventory audits and analytics.",
    category: "Tech Stack Decisions",
    difficulty: "medium",
    reason: "Assesses reasoning behind stack choices.",
    follow_up_question: "What is a Kafka partition?",
    is_learned: false,
    created_at: "2026-06-12T10:00:00Z"
  },
  {
    id: 5,
    project_id: "demo-project",
    question: "Explain how Cache-Aside caching is configured in the Product Catalog Service.",
    ideal_answer: "In ProductController/Service, when a product is requested, we first check Redis using a string key. If present (cache hit), we return it. If absent (cache miss), we query PostgreSQL, store the result in Redis with a Time-To-Live (TTL) of 1 hour, and return it.",
    category: "Performance & Caching",
    difficulty: "medium",
    reason: "Verifies caching patterns and optimization awareness.",
    follow_up_question: "How do you handle cache invalidation when a product is updated?",
    is_learned: false,
    created_at: "2026-06-12T10:00:00Z"
  }
];

export const demoSessions = [
  {
    id: 101,
    user_id: 1,
    project_id: "demo-project",
    question_id: 1,
    user_answer: "We use microservices so that if one service goes down, the others still work. Also we can deploy them separately.",
    score: 8,
    feedback: "The answer is correct and covers the primary advantages of fault isolation and independent deployment.",
    correct_points: "- Highlighted fault isolation (one service going down does not crash others)\\n- Correctly mentioned independent deployment models",
    missing_points: "- Could mention database-per-service pattern\\n- Could mention scaling specific modules independently",
    improved_answer: "Microservices allow independent deployment cycles and isolated horizontal scaling (e.g. scaling Order service under load). It also isolates faults, ensuring catalog queries work even if ordering is offline.",
    confidence_feedback: "Vocabulary is good and covers core concepts, though could incorporate formal terms like scaling dimensions.",
    suggestion: "Incorporate formal design keywords during live viva.",
    follow_up_question: "How do you achieve independent databases?",
    created_at: "2026-06-12T11:00:00Z"
  }
];

export const demoReport = {
  average_score: 8.0,
  best_category: "Architecture & Scalability",
  weak_category: "Databases & Transactions",
  questions_attempted: 1,
  improvement_areas: [
    "Study distributed transaction models like the Saga choreography pattern.",
    "Elaborate on how databases are kept isolated per microservice."
  ]
};

export const demoScripts = [
  {
    id: 201,
    project_id: "demo-project",
    script_type: "1-minute project introduction",
    duration: "1 min",
    script_content: `### 1-Minute Elevator Pitch

**Greeting & Title:**
"Good morning, members of the evaluation panel. Today, I am presenting my project, the **E-Commerce Microservices Platform**."

**Problem:**
"Modern monolithic e-commerce platforms struggle with scalability. Under heavy traffic (like holiday sales), a single slow checkout module can bottleneck database transactions and take the entire system offline, disrupting product browsing."

**Solution & Tech Stack:**
"To address this, I built a containerized microservices platform. The system separates the storefront catalog, ordering transactions, and inventory levels into separate services using **Spring Boot** and **PostgreSQL**. They are tied together by a **Spring Cloud API Gateway**."

**Key Highlight:**
"By employing **Apache Kafka** for asynchronous checkout events, we decouple database dependencies, allowing our system to maintain high availability and process customer orders resiliently."`,
    created_at: "2026-06-12T10:00:00Z"
  },
  {
    id: 202,
    project_id: "demo-project",
    script_type: "3-minute project explanation",
    duration: "3 mins",
    script_content: `### 3-Minute Presentation Script

**Slide 1: Introduction & System Goals (0:00 - 0:45)**
"Hello everyone. My project, the **E-Commerce Microservices Platform**, aims to solve reliability issues in online retail. By breaking the application into services registered on Eureka, we ensure that catalog, orders, and warehouses scale independently. Clients interact exclusively through a secure Gateway service."

**Slide 2: Core Engineering & Decoupling (0:45 - 2:00)**
"At the core of our tech stack, we use Java and Spring Boot for services, PostgreSQL for relational storage, Redis for fast cache retrieval, and Docker for service containerization. 
A major technical highlight is using **Apache Kafka** event topics. When an order is placed, instead of doing blocking HTTP calls, we fire an 'OrderCreated' event. The Inventory service consumes this message asynchronously, verifies stock, and responds. This prevents service-to-service lockups."

**Slide 3: Scalability, Caching & Conclusion (2:00 - 3:00)**
"To optimize product catalog browsing, we implemented a Cache-Aside pattern. Product details are cached in a Redis cluster, bypassing PostgreSQL for repeat reads.
In conclusion, this microservices setup ensures high availability, handles load spikes gracefully, and lays a foundation for zero-downtime deployments."`,
    created_at: "2026-06-12T10:00:00Z"
  }
];

export const demoScore = {
  id: 301,
  project_id: "demo-project",
  predicted_score: 46,
  grade_label: "Excellent",
  strengths: [
    "Clean microservices division using the Database-per-Service pattern.",
    "Resilient asynchronous checkout messaging using Apache Kafka.",
    "Optimized product lookups using a Redis Cache-Aside pattern."
  ],
  weaknesses: [
    "Lack of centralized configuration management (Spring Cloud Config Server).",
    "Missing distributed tracing logging (Spring Cloud Sleuth/Zipkin).",
    "Absence of unit tests in the gateway routing module."
  ],
  missing_features: [
    "Spring Cloud Config Server for remote git properties loading.",
    "Centralized Zipkin dashboard for tracking cross-service API requests.",
    "Integrated Stripe checkout mock payment gateway."
  ],
  improvement_plan: [
    "Add a Config Service to fetch application configurations from a secure GitHub repository.",
    "Integrate Sleuth/Zipkin for visualizing service latency.",
    "Write mock JUnit tests for service controller endpoints."
  ],
  quick_fixes: [
    "Move hardcoded Kafka topic names to application.yml configurations.",
    "Add global CORS configurations in the Gateway filter instead of individual services."
  ],
  advanced_improvements: [
    "Implement Kubernetes configuration maps and deploy on a local Minikube cluster.",
    "Setup Prometheus and Grafana for microservice performance metrics visualization."
  ],
  final_recommendation: "This is an outstanding project displaying strong architectural skills. For your presentation, focus on explaining how Kafka decouples the databases and how Redis prevents database connection pool exhaustion.",
  created_at: "2026-06-12T10:00:00Z"
};
