/**
 * Generador de contratos — Google Apps Script (web app)
 *
 * Flujo: el formulario (Index.html) calcula todos los textos (edad en letras,
 * fechas, DPI, etc.) y llama a generateContracts(). Aquí solo se crea la
 * carpeta "NOMBRE - AAAA-MM-DD", se copian las plantillas de Google Docs y se
 * reemplazan los marcadores {{TOKEN}}.
 */

const CONFIG = {
  // Carpeta de Drive donde se crean las carpetas de cada persona.
  // Déjalo vacío ('') para usar la raíz de "Mi unidad".
  PARENT_FOLDER_ID: 'https://drive.google.com/drive/folders/1ZEbJ0yLKnvxwNMSO3Dc2WFAmIohEITUs',

  // IDs de las plantillas (Google Docs). Ver README.md, paso 2.
  TEMPLATES: {
    confidencialidad: {
      label: 'Contrato de Confidencialidad',
      templateId: '1wafbKWQ-euxYJK5lkWyn-XWTA891eqe8mlnLARk2DCQ',
    },
    trabajo: {
      label: 'Contrato Individual de Trabajo',
      templateId: '1zmVVvxusN03HAczFMaUL9VN_DCTakT9DOtoMdOBrdWw',
    },
  },
};

/**
 * EMPRESAS. Cada una aparece en el selector del formulario. Para agregar otra, copia un bloque.
 *
 *  - repNacimiento: 'AAAA-MM-DD' del representante legal → su edad se calcula sola a la fecha de firma.
 *                   Si está vacío, el formulario pide la edad a mano en cada contrato.
 *  - carpetaId:     (opcional) carpeta propia de esa empresa; vacío = CONFIG.PARENT_FOLDER_ID.
 *  - dpi:           13 dígitos, sin espacios; el formulario lo pone en letras.
 *  - acta:          acta notarial de nombramiento (aplica a ambos contratos).
 *  - actaConf:      (opcional) si el contrato de confidencialidad cita un acta distinta a la del de trabajo.
 *  - Los textos del acta van como aparecen en el contrato (letras y número entre paréntesis).
 */
const SEDE_ALTUM = {
  conf: '2 calle 05-77 zona 14, Edificio Altum, Oficina nivel 6, Guatemala, Guatemala',
  trabajo: 'segunda (2) calle cero cinco guión setenta y siete (05-77), zona catorce (14), Edificio Altum, Oficina nivel seis (6), Guatemala, Guatemala',
};

const COMPANIES = {
  modus: {
    label: 'MODUS AD',
    nombre: 'MODUS AD, SOCIEDAD ANÓNIMA',
    carpetaId: '',
    direccion: SEDE_ALTUM,
    rep: {
      nombre: 'MAURICIO JOSE BARILLAS MORENO',
      repNacimiento: '1975-05-16',
      estadoCivil: 'soltero',
      profesion: 'arquitecto',
      dpi: '2545163860101',
      cargoConf: 'Presidente y Representante Legal',
      cargoTrabajo: 'PRESIDENTE DE CONSEJO DE ADMINISTRACIÓN Y REPRESENTANTE LEGAL',
    },
    acta: {   // la usa el contrato de trabajo
      notario: 'Mildred María Almengor Roca',
      fecha: 'dieciséis de agosto del año dos mil veintitrés',
      regNumero: 'setecientos nueve mil seiscientos cuarenta y cuatro (709,644)',
      regFolio: 'novecientos once (911)',
      regLibro: 'ochocientos veinte (820)',
      regFecha: 'dieciocho de agosto de dos mil veintitrés',
    },
    actaConf: {   // el contrato de confidencialidad de MODUS cita un acta distinta (pendiente de confirmar)
      notario: 'José Carlos Pérez Castellanos',
      fecha: 'treinta de octubre del año dos mil veinte',
      regNumero: 'seiscientos cinco mil cuatrocientos veintidós (605422)',
      regFolio: 'cuatrocientos cuarenta (440)',
      regLibro: 'setecientos cincuenta y seis (756)',
      regFecha: 'cuatro de noviembre de dos mil veinte',
    },
  },

  acamericas: {
    label: 'AC AMERICAS',
    nombre: 'AC AMERICAS, SOCIEDAD ANÓNIMA',
    carpetaId: '',
    direccion: SEDE_ALTUM,            // ← confirmar si AC AMERICAS tiene otra sede
    rep: {
      nombre: 'JOSÉ PABLO LABBÉ MELVILLE',
      repNacimiento: '1983-12-18',
      estadoCivil: 'casado',
      profesion: 'ingeniero civil',
      dpi: '2545600160101',
      cargoConf: 'Presidente y Representante Legal',
      cargoTrabajo: 'PRESIDENTE DE CONSEJO DE ADMINISTRACIÓN Y REPRESENTANTE LEGAL',
    },
    acta: {
      notario: 'José Carlos Pérez Castellanos',
      fecha: 'veintinueve de junio del año dos mil veintiuno',
      regNumero: 'seiscientos veintinueve mil seiscientos sesenta y siete (629667)',
      regFolio: 'setecientos seis (706)',
      regLibro: 'setecientos ochenta (780)',
      regFecha: 'quince de julio de dos mil veintiuno',
    },
  },

  hemisferio: {
    label: 'GRUPO HEMISFERIO',
    nombre: 'GRUPO HEMISFERIO, SOCIEDAD ANÓNIMA',
    carpetaId: '',
    direccion: SEDE_ALTUM,            // ← confirmar si GRUPO HEMISFERIO tiene otra sede
    rep: {
      nombre: 'KEEGAN BUCHHALTER MUNGUIA',
      repNacimiento: '',              // ← agregar 'AAAA-MM-DD' para calcular su edad automáticamente
      estadoCivil: 'soltero',
      profesion: 'Licenciado en Mercadotecnia',
      dpi: '3001132180101',
      cargoConf: 'Gerente General y Representante Legal',   // ← supuesto: no hay contrato de confidencialidad de esta empresa
      cargoTrabajo: 'GERENTE GENERAL Y REPRESENTANTE LEGAL',
    },
    acta: {
      notario: 'Mildred María Almengor Roca',
      fecha: 'veintidós de abril del año dos mil veinticuatro',
      regNumero: 'setecientos treinta y nueve mil cuatrocientos cincuenta y siete (739,457)',
      regFolio: 'noventa y cuatro (94)',
      regLibro: 'ochocientos treinta y un (831)',
      regFecha: 'veintiséis de abril de dos mil veinticuatro',
    },
  },
};

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Generador de contratos')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** Lo usa el formulario para avisar si falta configurar alguna plantilla. */
function getSetupStatus() {
  const out = {};
  Object.keys(CONFIG.TEMPLATES).forEach(function (key) {
    out[key] = isConfigured_(CONFIG.TEMPLATES[key].templateId);
  });
  return out;
}

/** Datos de las empresas para el selector del formulario. */
function getCompanies() {
  return COMPANIES;
}

/**
 * @param {{company:string, folderName:string, contracts:string[], values:Object<string,string>,
 *          byContract:Object<string,Object<string,string>>, pdf:boolean}} payload
 *   byContract: valores que solo aplican a un contrato (pisan a `values`).
 * @return {{folderUrl:string, folderName:string, files:{label:string,url:string}[], warnings:string[]}}
 */
function generateContracts(payload) {
  if (!payload || !payload.contracts || !payload.contracts.length) {
    throw new Error('Selecciona al menos un contrato.');
  }
  const values = payload.values || {};
  const selected = payload.contracts.map(function (key) {
    const tpl = CONFIG.TEMPLATES[key];
    if (!tpl) throw new Error('Contrato desconocido: ' + key);
    if (!isConfigured_(tpl.templateId)) {
      throw new Error('Falta el ID de la plantilla "' + tpl.label + '" en Code.gs (CONFIG).');
    }
    return { key: key, tpl: tpl };
  });

  const personName = String(values.NOMBRE || '').trim();
  if (!personName) throw new Error('Falta el nombre.');

  const company = COMPANIES[payload.company];
  if (!company) throw new Error('Selecciona la empresa.');

  const parentId = company.carpetaId || CONFIG.PARENT_FOLDER_ID;
  const parent = parentId ? DriveApp.getFolderById(idFrom_(parentId)) : DriveApp.getRootFolder();
  const folder = parent.createFolder(uniqueFolderName_(parent, sanitize_(payload.folderName || personName)));

  const files = [];
  const warnings = [];
  selected.forEach(function (s) {
    const baseName = s.tpl.label + ' - ' + sanitize_(toTitle_(personName));
    const copy = DriveApp.getFileById(idFrom_(s.tpl.templateId)).makeCopy(baseName, folder);
    const doc = DocumentApp.openById(copy.getId());
    fillDocument_(doc, Object.assign({}, values, (payload.byContract || {})[s.key] || {}));

    // Avisar si quedó algún {{TOKEN}} sin reemplazar (plantilla con marcador nuevo, etc.)
    const left = findLeftovers_(doc);
    if (left.length) warnings.push(s.tpl.label + ': sin completar → ' + left.join(', '));

    doc.saveAndClose();   // debe cerrarse antes de exportar para que el PDF incluya los cambios

    const entry = { label: s.tpl.label, url: copy.getUrl(), pdfUrl: '' };
    if (payload.pdf !== false) {
      const pdf = folder.createFile(copy.getAs(MimeType.PDF)).setName(baseName + '.pdf');
      entry.pdfUrl = pdf.getUrl();
    }
    files.push(entry);
  });

  return { folderUrl: folder.getUrl(), folderName: folder.getName(), files: files, warnings: warnings };
}

// ---------------------------------------------------------------- helpers

function fillDocument_(doc, values) {
  const containers = [doc.getBody()];
  if (doc.getHeader()) containers.push(doc.getHeader());
  if (doc.getFooter()) containers.push(doc.getFooter());

  Object.keys(values).forEach(function (key) {
    if (!/^[A-Z_]+$/.test(key)) return;
    const pattern = '\\{\\{' + key + '\\}\\}';
    const value = String(values[key] == null ? '' : values[key]);
    containers.forEach(function (c) { c.replaceText(pattern, value); });
  });
}

function findLeftovers_(doc) {
  const found = {};
  let r = doc.getBody().findText('\\{\\{[A-Z_]+\\}\\}');
  while (r) {
    const t = r.getElement().asText().getText();
    found[t.substring(r.getStartOffset(), r.getEndOffsetInclusive() + 1)] = true;
    r = doc.getBody().findText('\\{\\{[A-Z_]+\\}\\}', r);
  }
  return Object.keys(found);
}

/** Acepta un ID o una URL completa de Drive/Docs y devuelve solo el ID. */
function idFrom_(value) {
  const s = String(value).trim();
  const m = s.match(/\/(?:folders|d)\/([-\w]{20,})/) || s.match(/[?&]id=([-\w]{20,})/);
  return m ? m[1] : s;
}

function isConfigured_(id) {
  return !!id && id.indexOf('PEGAR_ID') !== 0;
}

function sanitize_(s) {
  return String(s).replace(/[\\\/:*?"<>|]/g, '-').replace(/\s+/g, ' ').trim();
}

function toTitle_(s) {
  return String(s).toLowerCase().replace(/(^|\s)\S/g, function (c) { return c.toUpperCase(); });
}

function uniqueFolderName_(parent, base) {
  let name = base, n = 1;
  while (parent.getFoldersByName(name).hasNext()) {
    n += 1;
    name = base + ' (' + n + ')';
  }
  return name;
}
