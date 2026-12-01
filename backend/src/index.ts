import express, { Request, Response } from 'express';
import { Role, AuthRequest, generateToken, verifyJWT } from './middlewares/auth.middleware.js';

const app = express();
app.use(express.json());

const PORT = 3000;
const GRAPHDB_URL = process.env.GRAPHDB_URL || 'http://localhost:7200/repositories/adappta';

const VARIABLE_PERMISSIONS: Record<string, Role> = {
  refArea: 'public',
  refPeriod: 'public',
  dataSet: 'public',
  proportionPopulationSpanishNationality: 'technician',
  proportionSinglePersonHouseholds: 'researcher',
};

const ALLOWED_LEVELS: Record<Role, Role[]> = {
  public: ['public'],
  technician: ['public', 'technician'],
  researcher: ['public', 'technician', 'researcher'],
};

// Consulta SPARQL y filtrado
function buildSparqlQuery(role: Role, areaCode?: string): string {
  const hideSuppressed =
    role !== 'researcher'
      ? 'FILTER(!CONTAINS(STR(?valor), "Suppressed"))'
      : '';

  const filterArea = areaCode
    ? `FILTER(CONTAINS(STR(?obs), "${areaCode}"))`
    : '';

  return `
    PREFIX qb: <http://purl.org/linked-data/cube#>
    SELECT ?obs ?propiedad ?valor
    WHERE {
      GRAPH ?grafo {
        ?obs a qb:Observation ;
             ?propiedad ?valor .
        ${filterArea}
        ${hideSuppressed}
      }
    }
    LIMIT 50
  `;
}

async function getFilteredGraphData(role: Role, area?: string) {
  const response = await fetch(GRAPHDB_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/sparql-query',
      Accept: 'application/sparql-results+json',
    },
    body: buildSparqlQuery(role, area),
  });

  if (!response.ok) {
    throw new Error(`Error HTTP ${response.status} desde GraphDB`);
  }

  const rawData = await response.json();
  const userAllowedLevels = ALLOWED_LEVELS[role];

  const cleanResults = rawData.results.bindings
    .map((row: any) => {
      const propName = row.propiedad.value.split(/[#/]/).pop() || '';
      const requiredLevel = VARIABLE_PERMISSIONS[propName] || 'public';

      return {
        observacion: row.obs.value.split('/').pop(),
        variable: propName,
        valor: row.valor.value,
        nivel_exigido: requiredLevel,
      };
    })
    .filter((item: any) => userAllowedLevels.includes(item.nivel_exigido));

  return {
    usuario_actual: role,
    permisos_activos: userAllowedLevels,
    ve_datos_censurados: role === 'researcher',
    total_filas_devueltas: cleanResults.length,
    resultados: cleanResults,
  };
}


// Rutas Públicas
app.post('/api/public/login', (req: Request, res: Response) => {
  const { username, role } = req.body as { username?: string; role?: Role };

  if (!username || !role || !['technician', 'researcher'].includes(role)) {
    res.status(400).json({
      error: 'Envía { "username": "ana", "role": "technician" | "researcher" }',
    });
    return;
  }

  const token = generateToken({ userId: username, role });
  res.json({ mensaje: 'Autenticación correcta', role, token });
});

app.get('/api/public/datos', async (req: Request, res: Response) => {
  const area = req.query.area as string | undefined;

  try {
    const data = await getFilteredGraphData('public', area);
    res.json(data);
  } catch (err: any) {
    res.status(502).json({ error: 'GraphDB no responde', detalle: err.message });
  }
});

// Rutas privadas
app.get('/api/private/datos', verifyJWT, async (req: AuthRequest, res: Response) => {
  const area = req.query.area as string | undefined;
  const role = req.user!.role;

  try {
    const data = await getFilteredGraphData(role, area);
    res.json({
      usuario_autenticado: req.user!.userId,
      ...data,
    });
  } catch (err: any) {
    res.status(502).json({ error: 'GraphDB no responde', detalle: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Servidor seguro listo en http://localhost:${PORT}`);
});