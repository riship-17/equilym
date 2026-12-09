# OPD Mini-Module

A small Outpatient Department (OPD) application: register patients, book appointments with doctors, run a consultation (vitals and notes), and view a patient's consultation history.

- Backend: Spring Boot 3.5.16, Java 17, Maven wrapper, Spring Data JPA, MySQL. Base package `com.opd`.
- Frontend: Angular 22, standalone components, signals, `ReactiveFormsModule`.

## 1. Prerequisites

- Java 17 or newer
- Node 22 or newer (with npm)
- MySQL 8 or newer, or Docker to run MySQL in a container

## 2. How to run

MySQL first. The project was developed against MySQL 8.4 running in Docker:

```bash
docker run -d --name opd-mysql -e MYSQL_ROOT_PASSWORD=root -e MYSQL_DATABASE=opd_db -p 3306:3306 mysql:8.4
```

A local MySQL listening on :3306 works equally well. The tables are created automatically by `spring.jpa.hibernate.ddl-auto=update`, and the JDBC URL has `createDatabaseIfNotExist=true`.

Backend (runs on http://localhost:8080):

```bash
cd backend
./mvnw spring-boot:run
```

Alternative: `./mvnw package -DskipTests && java -jar target/opd-backend-0.0.1-SNAPSHOT.jar`.

Frontend (runs on http://localhost:4200):

```bash
cd frontend
npm install && npx ng serve
```

Open http://localhost:4200.

On first start `DataSeeder` inserts 4 doctors and 3 demo patients, only if those tables are empty.

### Database credentials

Credentials come from the environment variables `DB_USERNAME` and `DB_PASSWORD`, defaulting to `root` / `root`. They are read in `backend/src/main/resources/application.properties`:

```properties
spring.datasource.username=${DB_USERNAME:root}
spring.datasource.password=${DB_PASSWORD:root}
```

Example with other credentials:

```bash
DB_USERNAME=opd_user DB_PASSWORD=secret ./mvnw spring-boot:run
```

The JDBC URL (host, port, database `opd_db`) is on the `spring.datasource.url` line of the same file. OPD hours and slot length are in the same file too: `opd.hours.start=08:00`, `opd.hours.end=22:00`, `opd.slot-minutes=15`.

### Why the frontend calls `/api` through a proxy

`frontend/src/app/core/api.config.ts` sets `API_BASE = '/api'` (relative). `ng serve` forwards `/api` to http://localhost:8080 using `frontend/proxy.conf.json`.

Reason: the dev browser used for testing blocked cross-origin PATCH requests at the CORS preflight stage, even though the backend returns a correct `Access-Control-Allow-Methods` header. As a result the Start and Cancel buttons (which use PATCH) failed. Going through the dev-server proxy makes every call same-origin, so no preflight happens at all.

The backend still has a CORS configuration (`CorsConfig`) that allows `http://localhost:4200` for GET, POST, PUT, PATCH, DELETE and OPTIONS on `/api/**`. So setting `API_BASE` in `frontend/src/app/core/api.config.ts` back to `http://localhost:8080/api` also works in browsers that permit cross-origin PATCH.

## 3. ER diagram

Column names and types are taken from the JPA entity classes (`com.opd.entity`). Enums are stored as strings (`@Enumerated(EnumType.STRING)`).

```mermaid
erDiagram
    PATIENT ||--o{ APPOINTMENT : "has"
    DOCTOR  ||--o{ APPOINTMENT : "attends"
    APPOINTMENT ||--o| CONSULTATION : "completed by"

    PATIENT {
        bigint id PK "auto increment"
        varchar_100 name "not null"
        varchar_10 gender "MALE, FEMALE, OTHER"
        int age "not null"
        varchar_10 phone "not null, indexed, NOT unique"
        datetime created_at "not null"
    }
    DOCTOR {
        bigint id PK "auto increment"
        varchar_100 name "not null"
        varchar_100 specialization "not null"
    }
    APPOINTMENT {
        bigint id PK "auto increment"
        bigint patient_id FK "not null"
        bigint doctor_id FK "not null"
        date appointment_date "not null"
        time appointment_time "not null"
        varchar_20 status "BOOKED, IN_PROGRESS, COMPLETED, CANCELLED"
        datetime created_at "not null"
    }
    CONSULTATION {
        bigint id PK "auto increment"
        bigint appointment_id FK "not null, UNIQUE"
        decimal_4_1 temperature "not null"
        int pulse "not null"
        varchar_7 blood_pressure "optional"
        varchar_1000 notes "not null"
        datetime completed_at "not null"
    }
```

Relationships:

- Patient 1 to N Appointment (`appointment.patient_id`)
- Doctor 1 to N Appointment (`appointment.doctor_id`)
- Appointment 1 to 0..1 Consultation (`consultation.appointment_id`, unique)

Indexes declared on the entities: `idx_patient_phone` (patient.phone), `idx_appt_doctor_slot` (doctor_id, appointment_date, appointment_time) and `idx_appt_date` (appointment_date).

## 4. REST API

Base path `/api`, JSON in and out. Errors use one JSON shape (`ApiError`: status, error, message, optional `fieldErrors`) produced by `GlobalExceptionHandler`.

| Method | Path | Purpose | Success status |
|---|---|---|---|
| POST | `/api/patients` | Register a patient | 201 |
| GET | `/api/patients` | List patients, newest first. Optional `?search=` matches name (contains, ignore case) or phone (contains) | 200 |
| GET | `/api/patients/{id}` | Get one patient | 200 |
| GET | `/api/doctors` | List doctors | 200 |
| POST | `/api/doctors` | Add a doctor | 201 |
| POST | `/api/appointments` | Book an appointment (status starts as BOOKED) | 201 |
| GET | `/api/appointments/today` | Today's appointments, ordered by time | 200 |
| GET | `/api/appointments?date=yyyy-MM-dd` | Appointments for a date, ordered by time. Without `date`, uses today | 200 |
| GET | `/api/appointments/{id}` | Get one appointment | 200 |
| PATCH | `/api/appointments/{id}/start` | BOOKED to IN_PROGRESS | 200 |
| PATCH | `/api/appointments/{id}/cancel` | BOOKED or IN_PROGRESS to CANCELLED | 200 |
| POST | `/api/consultations` | Save the consultation and complete the appointment | 201 |
| GET | `/api/consultations/patient/{patientId}` | A patient's consultation history, newest first | 200 |

Failure statuses used: 400 (validation or business-rule input errors), 404 (unknown patient, doctor or appointment), 409 (conflicts and invalid status transitions), 500 (unexpected).

## 5. Business rules

### Booking (`AppointmentService.book`)

1. The patient must exist, otherwise 404.
2. The doctor must exist, otherwise 404.
3. The date and time must not be in the past, otherwise 400.
4. The date must be at most 30 days ahead (`MAX_DAYS_AHEAD`), otherwise 400.
5. The time must be a valid slot inside OPD hours (`validateSlot`): minutes divisible by the slot length (15), and between the start (08:00) and the last slot (end 22:00 minus 15 minutes = 21:45), otherwise 400.
6. The doctor must not have another non-CANCELLED appointment at the same date and time, otherwise 409.
7. The patient must not have another non-CANCELLED appointment at the same date and time, otherwise 409.

New appointments start as `BOOKED`. Request field validation (required fields, formats) happens before the service via Bean Validation on the request records, and returns 400 with `fieldErrors`.

### Status changes (`AppointmentService`)

- `start`: only BOOKED can start, otherwise 409.
- `cancel`: only BOOKED or IN_PROGRESS can be cancelled, otherwise 409.

### Consultation (`ConsultationService.complete`, `@Transactional`)

1. The appointment must exist, otherwise 404.
2. If the appointment is COMPLETED, 409 `Consultation already completed`. If it is CANCELLED, 409 `A cancelled appointment cannot be consulted`.
3. The appointment must be IN_PROGRESS, otherwise 409 `Appointment must be started before it can be completed (current status: BOOKED)`. Only IN_PROGRESS to COMPLETED is a legal transition, so a visit must be started before it can be completed.
4. If a consultation already exists for the appointment (`existsByAppointmentId`), 409 `Consultation already completed`. The unique constraint on `consultation.appointment_id` is the database-level backstop.
5. The consultation is saved and the appointment status is set to COMPLETED in the same transaction.

Input validation on `ConsultationRequest`: temperature 34.0 to 43.0, pulse 30 to 220, blood pressure optional and shaped like `120/80`, notes required, 5 to 1000 characters.

Because this is the only path to COMPLETED, an appointment can never be completed without a stored consultation summary. The UI reinforces the same rule: the Consult button is only offered for IN_PROGRESS appointments.

Patient input validation (`PatientRequest`): name 2 to 100 characters, letters, spaces, dots, apostrophes and hyphens only; age 0 to 120; phone a 10-digit Indian mobile number matching `^[6-9]\d{9}$`.

## 6. Status flow

```mermaid
stateDiagram-v2
    [*] --> BOOKED : book
    BOOKED --> IN_PROGRESS : start
    IN_PROGRESS --> COMPLETED : save consultation
    BOOKED --> CANCELLED : cancel
    IN_PROGRESS --> CANCELLED : cancel
    COMPLETED --> [*]
    CANCELLED --> [*]
```

```
BOOKED ----start----> IN_PROGRESS ----save consultation----> COMPLETED
  |                        |
  +-------cancel-----------+----> CANCELLED
```

COMPLETED and CANCELLED are final. The only path to COMPLETED is `ConsultationService.complete`.

## 7. Design decisions

- **Separate tables (patient, doctor, appointment, consultation).** Each table holds one kind of fact. A patient's name and phone are stored once, not repeated on every appointment, and a consultation (vitals and notes) is separate from the booking because it only exists after the visit happens. This is normalization: no duplicated data, so no update anomalies.
- **Status enum instead of booleans.** An appointment is in exactly one of four states. Booleans such as `isStarted`, `isCompleted`, `isCancelled` could be combined into impossible states (completed and cancelled at once). A single `AppointmentStatus` column makes illegal states unrepresentable and makes the transition rules simple to check. It is stored as a string (`EnumType.STRING`) so reordering the enum cannot corrupt data.
- **DTOs (Java records) instead of exposing entities.** The API contract is separate from the database model. Requests carry only the fields a client may send (with validation annotations), responses carry only what the screen needs (for example `AppointmentResponse` flattens patient and doctor names), and lazy-loaded relations are never serialized by accident. Records are immutable and short.
- **`@Transactional` consultation save.** `ConsultationService.complete` inserts the consultation and sets the appointment to COMPLETED inside one transaction. Both commit together or both roll back, so an appointment can never be COMPLETED without a summary, and a summary can never exist for an appointment that is not completed.
- **Unique constraint on `consultation.appointment_id`.** The service checks `existsByAppointmentId` first, but two simultaneous requests could both pass that check. The unique constraint makes the database reject the second one (reported as 409 by `GlobalExceptionHandler`). It also encodes the "one consultation per appointment" rule in the schema itself.
- **Phone is deliberately NOT unique.** Family members in India often share one mobile number, so a unique phone would wrongly block registering a spouse or child. The column is indexed (`idx_patient_phone`) for search, not unique. Patients are told apart by their `id` and name.

## 8. Review cheat-sheet

**Spring Boot.** A framework that sets up a Spring application with sensible defaults: auto-configuration, an embedded Tomcat server, and starter dependencies. You write `main` plus annotated classes and run a single jar, with no separate server install.

**Dependency injection.** A class declares what it needs (for example a repository in its constructor) and Spring creates and passes in the instance. The class does not call `new` itself, which keeps classes loosely coupled and easy to test. This project uses constructor injection everywhere.

**`@Controller` vs `@RestController`.** `@Controller` methods normally return a view name for HTML rendering. `@RestController` is `@Controller` plus `@ResponseBody`: return values are written straight to the HTTP response as JSON. All controllers here are `@RestController`.

**`@Service` / `@Repository` / `@Autowired`.** `@Service` marks the business-logic layer (rules live in `AppointmentService`). `@Repository` marks the data-access layer; here the repositories are Spring Data interfaces and are picked up automatically. `@Autowired` asks Spring to inject a dependency; it is optional on a class with a single constructor, so this project omits it.

**JPA vs Hibernate.** JPA is the Java standard (a specification: annotations such as `@Entity` and interfaces). Hibernate is the implementation that actually generates the SQL. Spring Data JPA sits on top and generates repository methods from their names.

**`save()` vs `findById()`.** `save(entity)` inserts a new row, or updates it if the entity already has an id. `findById(id)` reads a row by primary key and returns an `Optional`, which the services turn into a 404 when empty.

**Primary key / foreign key.** A primary key (`id`) uniquely identifies a row in its table. A foreign key (for example `appointment.patient_id`) is a column that refers to another table's primary key and keeps the data consistent: you cannot book an appointment for a patient that does not exist.

**One-to-many.** One row on the "one" side relates to many rows on the "many" side: one patient has many appointments. The foreign key lives on the "many" table. In JPA this is `@ManyToOne` on `Appointment.patient`. The appointment-to-consultation link is `@OneToOne` with a unique foreign key.

**Normalization.** Organizing tables so each fact is stored once, by splitting data into related tables joined by keys. It avoids duplicated data and inconsistent updates (change a doctor's specialization in one row, not in every appointment).

**Angular components.** A component is a class plus an HTML template that controls one piece of the screen, for example `AppointmentsPage`. They are standalone here (no NgModule) and hold state in signals.

**Angular services.** Plain classes that hold logic or API calls shared across components, such as `AppointmentService` (Angular), marked `@Injectable({ providedIn: 'root' })`.

**Angular DI.** Angular creates services and hands them to components. This project uses the `inject()` function, for example `private readonly http = inject(HttpClient)`.

**HttpClient.** Angular's HTTP client (`http.get`, `http.post`, `http.patch`). It returns RxJS Observables, which send nothing until `.subscribe()` is called, and it parses JSON into typed objects.

**Reactive Forms.** Forms defined in the component class with `FormBuilder`, `FormGroup`, `FormControl` and `Validators`, then bound to the template with `[formGroup]` and `formControlName`. The class owns the form state and validation, which makes it easy to read the value (`getRawValue()`) and test.

## 9. Trace: "Book appointment"

1. **Click.** On the Appointments page the user picks patient, doctor, date and slot, then clicks "Book appointment". The form in `appointments.page.html` has `(ngSubmit)="book()"`.
2. **Component method.** `AppointmentsPage.book()` (`pages/appointments/appointments.page.ts`) checks `form.invalid` (if invalid it calls `markAllAsTouched()` and stops), sets `saving` to true, reads `form.getRawValue()` and builds an `AppointmentRequest` (`patientId`, `doctorId`, `appointmentDate` as `yyyy-MM-dd`, `appointmentTime` as `HH:mm`).
3. **Angular service.** It calls `AppointmentService.book(body)` (`core/services/appointment.service.ts`), which does `this.http.post<Appointment>(`${API_BASE}/appointments`, body)`.
4. **HttpClient POST.** `HttpClient` serializes the body to JSON and sends `POST /api/appointments` to the page's own origin (http://localhost:4200). The request is only sent because the component calls `.subscribe(...)`.
5. **Proxy.** `ng serve` matches `/api` in `proxy.conf.json` and forwards the request to http://localhost:8080/api/appointments. Same-origin from the browser's view, so no CORS preflight.
6. **Controller.** `AppointmentController.book(@Valid @RequestBody AppointmentRequest request)` receives it. Jackson converts the JSON to the record, `@Valid` runs the Bean Validation annotations (all four fields `@NotNull`); failures become a 400 through `GlobalExceptionHandler`. The method is annotated `@ResponseStatus(HttpStatus.CREATED)` and calls `appointmentService.book(request)`.
7. **Service rules.** `AppointmentService.book` (`@Transactional`) runs, in order: `patientService.getPatientOrThrow` (rule 1, 404), `doctorService.getDoctorOrThrow` (rule 2, 404), the not-in-the-past check (3), the 30-day window (4), `validateSlot` (5), then the doctor clash check (6) and the patient clash check (7). Rules 3 to 5 throw `BadRequestException` (400); rules 6 and 7 throw `ConflictException` (409).
8. **Repository checks.** Rules 6 and 7 call `AppointmentRepository.existsByDoctorIdAndAppointmentDateAndAppointmentTimeAndStatusNot(...)` and `existsByPatientIdAndAppointmentDateAndAppointmentTimeAndStatusNot(...)`, passing `AppointmentStatus.CANCELLED` so cancelled slots can be reused. Spring Data derives the SQL from the method names.
9. **Save.** If all rules pass, `new Appointment(patient, doctor, date, time)` (status BOOKED) is passed to `appointmentRepository.save(...)`. Hibernate runs the `INSERT INTO appointment ...` against MySQL; `@PrePersist` sets `created_at` and MySQL generates the `id`. The transaction commits when the method returns.
10. **Response DTO.** `AppointmentService.toResponse` maps the entity to an `AppointmentResponse` record (ids, patient name and phone, doctor name and specialization, date, time, status). The controller returns it with status 201 and Jackson writes it as JSON.
11. **Back through the proxy.** The dev server relays the JSON response to the browser.
12. **Success.** `HttpClient` emits the parsed `Appointment` to the `next` handler in `book()`: `saving` goes back to false, `ToastService.success("Booked <patient> with <doctor> at <time>")` shows the toast, the time field is cleared, and the list is reloaded for the booked date with `load(...)` (`AppointmentService.findByDate`).

On failure, the `error` handler calls `extractErrorMessage(err)` (`core/error.util.ts`), which reads the `message` (and `fieldErrors`) from the JSON `ApiError` body, and shows it with `ToastService.error(...)`. For example, a double-booked doctor shows the 409 message "<doctor> already has an appointment on <date> at <HH:mm>".
