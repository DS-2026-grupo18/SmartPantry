# SmartPantry

Repositorio del Trabajo Práctico Integrador de Desarrollo de Software 2026 - UTN FRCU.  
Solución monolítica en capas basada en **ABP Framework (Layered)** con frontend en **Angular** y persistencia mediante **Entity Framework Core**.

## Integrantes
- Bogado Florencia (@florenciabogado)
- Canela Miranda (@MirandaCanela)
- Gomez Serena (@seregomez)
- Torres Sofia (@sofitorres)

---

## Requisitos Previos
Para compilar y ejecutar la solución en un entorno local, se requiere contar con las siguientes herramientas instaladas:

- **.NET 10 SDK** y **Visual Studio 2022 / 2026** (con la carga de trabajo *Desarrollo de ASP.NET y web*).
- **Node.js 24 LTS** (versión `24.15.0` o superior). Comprobar con:
  ```bash
  node --version
  ```
- **Yarn 1.22.x** o **npm**. Comprobar con:
  ```bash
  yarn --version
  ```
- **SQL Server LocalDB** o **SQL Server Express** instalado localmente.
- **SQL Server Management Studio (SSMS)** para inspeccionar la base de datos local.
- **ABP CLI** o **ABP Studio Desktop**. Comprobar con:
  ```bash
  dotnet tool install -g Volo.Abp.Studio.Cli
  ```
- **Git**. Comprobar con:
  ```bash
  git --version
  ```

---

## Configuración Local de Base de Datos
La cadena de conexión a la base de datos local se configura en la sección `ConnectionStrings:Default` de los siguientes dos archivos:
- `src/SmartPantry.DbMigrator/appsettings.json`
- `src/SmartPantry.HttpApi.Host/appsettings.json`

### Cadena de conexión utilizada (LocalDB)
```json
"ConnectionStrings": {
  "Default": "Server=(localdb)\\MSSQLLocalDB;Database=SmartPantry;Trusted_Connection=True;TrustServerCertificate=True"
}
```

> **Nota de seguridad:** No versionar credenciales ni contraseñas. En caso de utilizar un servidor remoto o usuario SQL con contraseña, emplear la variable de entorno `ConnectionStrings__Default` o el almacenamiento seguro de **User Secrets** de .NET:
> ```bash
> dotnet user-secrets set "ConnectionStrings:Default" "<cadena-de-conexion>"
> ```

---

## Puesta en Marcha

### 1. Restaurar dependencias y paquetes de ABP
Desde la raíz del repositorio ejecutar:
```powershell
abp install-libs
dotnet restore .\SmartPantry.slnx
```

### 2. Crear y migrar la Base de Datos (DbMigrator)
Ejecutar el proyecto migrador para crear la base local y aplicar la siembra de datos iniciales:
```powershell
dotnet run --project .\src\SmartPantry.DbMigrator
```

### 3. Iniciar el Backend (API Host)
En una terminal ejecutar:
```powershell
dotnet run --project .\src\SmartPantry.HttpApi.Host
```
- **Swagger UI:** https://localhost:44328/swagger  
*(En la primera ejecución en una máquina nueva, ejecutar previamente `dotnet dev-certs https --trust` para confiar en el certificado SSL de desarrollo).*

### 4. Iniciar el Frontend (Angular)
En una segunda terminal, ingresar a la carpeta `angular`, instalar paquetes y levantar el servidor:
```powershell
cd angular
yarn install # o npm install
yarn start   # o npm start
```
- **Aplicación Web:** http://localhost:4200

---

## Verificación y Tests

### Backend (.NET)
Comandos para compilar la solución y ejecutar las pruebas automatizadas:
```powershell
dotnet build .\SmartPantry.slnx
dotnet test .\SmartPantry.slnx
```

### Frontend (Angular)
Comandos para compilar el frontend y ejecutar las pruebas unitarias:
```powershell
cd angular
npm run build
npm test
```

---

## TP 10 - Interfaz de Usuario con Angular: "Mi Despensa" (RF-11)

### 1. Decisión sobre los ítems consumidos (Regla de negocio 6)
De acuerdo a la **regla de negocio 6**, los ítems que se marcan como consumidos no se borran automáticamente de la base de datos. En la aplicación:
- Se conservan como historial visible dentro de la grilla de despensa.
- Se diferencian visualmente a través del estado: los ítems activos muestran un badge verde (`Activo`) y disponen de la acción de consumo, mientras que los consumidos muestran un badge secundario (`Consumido`) y ocultan dicha acción para prevenir consumos redundantes.
- Si el usuario desea remover definitivamente un ítem consumido de su despensa, puede realizarlo de forma explícita mediante la opción "Eliminar".

### 2. Justificación sobre el uso de ListService
En el componente `PantryComponent` se optó por invocar directamente `PantryItemService.getList(...)` gestionando el ciclo de vida mediante observables y variables de estado (`isLoading`, `hasError`, `items`). Esto permite:
- Control fino y desacoplado de los **cuatro estados de pantalla** exigidos por la cátedra (carga con spinner, error con botón de reintento, lista vacía con mensaje informativo y tabla de resultados).
- Total independencia de la plantilla genérica para facilitar pruebas unitarias sin dependencias externas de rendering o stream de suscripción global de `ListService`.

### 3. Criterio de fechas y localización
- **Formato y presentación:** Las fechas se renderizan mediante pipes de Angular (`date:'mediumDate'`), adaptándose a la configuración regional de la aplicación y del navegador del usuario.
- **Criterio UTC:** Coincide con el criterio establecido en el worker de vencimientos del **TP 08**. El backend almacena las fechas truncadas a nivel de día bajo UTC (`DateTime?.Date`). Al editar un ítem, el frontend envía la fecha normalizada en ISO UTC (`toISOString()`), garantizando coherencia temporal y evitando desfases horarios locales.
- **Datos faltantes (RF-09):** Cuando un ítem no posee cantidad, unidad o fecha de vencimiento cargada, la tabla lo comunica claramente con la etiqueta localizada `::Pantry:NotSpecified` ("Sin especificar" / "Not specified") sin inventar valores ficticios.

### 4. Manejo de errores y validaciones
- **Validación del lado del cliente y servidor:** El formulario reactivo de edición valida que la cantidad no sea negativa (`min: 0`), que la unidad no exceda los 50 caracteres (`maxLength: 50`) y que la fecha de vencimiento sea válida, deshabilitando el guardado mientras haya errores o mientras se procesa la petición (`isSaving`). Estas reglas coinciden con los DataAnnotations del DTO (`UpdatePantryItemDto`) y validaciones del dominio (`PantryItem.SetQuantity`).
- **Manejo de errores HTTP:** en la carga, el componente maneja el error por sí mismo, es decir, muestra el banner localizado con botón para reintentar. Por eso, llama a 'getList' con '{skipHandleError: true}', para que ABP no muestre además su ventana genérica, que incluye detalles técnicos de la petición. Al guardar, consumir y eliminar se mantiene el manejo predeterminado de ABP, que informa el mensaje del servidor. Si la actualización es rechazada el modal no se cierra y los valores ingresados no se pierden, permitiendo corregirlos.
- **Confirmación de eliminación:** La eliminación requiere confirmación mediante `ConfirmationService` de `@abp/ng.theme.shared`. Si el usuario cancela, no se emite ninguna petición HTTP hacia el servidor.
- **Aislamiento por usuario:** El backend (`PantryItemAppService`) obtiene siempre el usuario autenticado mediante `ICurrentUser.GetId()`. Si se intenta acceder a un ítem inexistente o perteneciente a otro usuario, el servicio responde con `EntityNotFoundException` (HTTP 404), garantizando aislamiento absoluto de datos entre usuarios.

### 5. Verificación en ancho de pantalla reducido
- **Anchos probados:** `360 × 800 px` y `375 × 812 px` (viewport móvil con los estilos Bootstrap / LeptonX Lite de la aplicación).
- **Resultado de desplazamiento horizontal:** **No se produce desplazamiento horizontal** de la página en ninguno de los dos anchos probados (`scrollWidth === clientWidth`, sin elementos con desbordamiento horizontal).
- **Adaptación implementada:** En anchos menores a `768 px` (`d-md-none`), cada ítem se presenta en una tarjeta vertical con quiebre de texto (`text-break`) y botones de acción con ajuste automático (`d-flex flex-wrap gap-2`), y el banner de error también envuelve su botón de reintento (`flex-wrap gap-2`). A partir de `768 px` (`d-none d-md-block`), se mantiene la vista tabular dentro de `.table-responsive`.

### 6. Resumen de Pruebas Automatizadas
- **Backend (.NET):** 47 pruebas unitarias y de integración en verde (`SmartPantry.Domain.Tests`, `SmartPantry.Application.Tests`, `SmartPantry.EntityFrameworkCore.Tests`).
- **Frontend (Angular / Vitest + TestBed):** 10 pruebas unitarias en verde sobre el componente y su plantilla real (`pantry.component.html`), que cubren:
  1. Respuesta del listado pendiente mediante `Subject` de RxJS: comprueba que se renderiza el estado de carga (`.spinner-border` y `::Pantry:Loading`) **sin mostrar** el mensaje de lista vacía (`.alert-info` / `::Pantry:Empty`), y que al resolverse la petición desaparece la carga y se muestra el estado correspondiente.
  2. Carga inicial y despliegue del estado con resultados.
  3. Manejo de estado de despensa vacía.
  4. Manejo de estado de error del backend con opción de reintentar.
  5. Carga de la lista con `skipHandleError`, para mostrar solo el banner de error propio.
  6. Validación de cantidad no negativa en el formulario de edición.
  7. Validación de fecha de vencimiento válida en el formulario de edición.
  8. Envío exitoso con datos válidos de edición.
  9. Confirmación de eliminación y llamada al servicio.
  10. Cancelación de confirmación sin llamada al servidor.
