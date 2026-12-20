const SHEET_ID = import.meta.env.VITE_GOOGLE_SHEET_ID || '1Pj9It9KCzWw5OYySyeNpbrSAMdO3MaGl46KNzL2U4hA';
const SHEET_GID = import.meta.env.VITE_GOOGLE_SHEET_GID || '0';
const CSV_URL = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&gid=${SHEET_GID}`;

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (char === '"' && quoted && text[i + 1] === '"') { cell += '"'; i += 1; }
    else if (char === '"') quoted = !quoted;
    else if (char === ',' && !quoted) { row.push(cell.trim()); cell = ''; }
    else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && text[i + 1] === '\n') i += 1;
      row.push(cell.trim());
      if (row.some(Boolean)) rows.push(row);
      row = []; cell = '';
    } else cell += char;
  }
  row.push(cell.trim());
  if (row.some(Boolean)) rows.push(row);
  return rows;
}

const normalize = (value) => value.toLocaleLowerCase('pt-PT').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');

function columnIndex(headers, candidates) {
  return headers.findIndex((header) => candidates.includes(normalize(header)));
}

export async function fetchMenu() {
  const response = await fetch(CSV_URL);
  if (!response.ok) throw new Error('Não foi possível carregar o menu da Google Sheet.');
  const rows = parseCsv(await response.text());
  if (rows.length === 0) return [];

  const headers = rows[0];
  const indexes = {
    category: columnIndex(headers, ['categoria', 'category', 'secao', 'section', 'grupo']),
    subcategory: columnIndex(headers, ['subcategoria', 'subcategory', 'subcat']),
    name: columnIndex(headers, ['nome', 'produto', 'item', 'name', 'product', 'artigo']),
    description: columnIndex(headers, ['descricao', 'description', 'detalhes']),
    price: columnIndex(headers, ['preco', 'price', 'valor']),
    available: columnIndex(headers, ['disponivel', 'available', 'ativo', 'visivel']),
    order: columnIndex(headers, ['ordem', 'order', 'posicao', 'sort']),
    promotion: columnIndex(headers, ['promocaodasemana', 'promocaosemana', 'promocao', 'destaque', 'ofertasemana']),
    promotionalPrice: columnIndex(headers, ['precopromocional', 'precooferta', 'precoespecial']),
  };

  if (indexes.category < 0 || indexes.name < 0 || indexes.price < 0) {
    throw new Error('Confirma que a primeira linha da Sheet tem as colunas “categoria”, “nome” e “preco”.');
  }

  const parsed = rows.slice(1).map((cells, index) => {
    const value = (key) => indexes[key] >= 0 ? (cells[indexes[key]] || '').trim() : '';
    const availableText = normalize(value('available'));
    const available = !['nao', 'false', '0', 'inativo', 'indisponivel', 'no'].includes(availableText);
    const order = Number.parseFloat(value('order'));
    const rawCategory = value('category');
    const categoryKey = normalize(rawCategory);
    const isPromotionCategory = ['promocaodasemana', 'promocao', 'ofertasemana'].includes(categoryKey);
    const promotionValue = normalize(value('promotion'));
    const isPromotion = isPromotionCategory || (Boolean(promotionValue) && !['nao', 'false', '0', 'no'].includes(promotionValue));
    return {
      id: `${index}-${value('name')}`,
      category: rawCategory,
      subcategory: value('subcategory'),
      name: value('name'),
      description: value('description'),
      price: value('price'),
      promotionalPrice: value('promotionalPrice'),
      isPromotion,
      available,
      order: Number.isFinite(order) ? order : index,
    };
  }).filter((item) => item.name && item.category && item.available)
    .sort((a, b) => a.order - b.order);

  return parsed.sort((a, b) => {
    if (a.isPromotion !== b.isPromotion) return a.isPromotion ? -1 : 1;
    return a.order - b.order;
  });
}

export function formatPrice(raw) {
  const text = String(raw ?? '').trim();
  if (text.includes('/')) {
    return text.split('/').map((part) => {
      const cleanedPart = part.trim().replace(/€/g, '').replace(/\s/g, '').replace(',', '.');
      const amountPart = Number.parseFloat(cleanedPart);
      return Number.isFinite(amountPart)
        ? `${new Intl.NumberFormat('pt-PT', { maximumFractionDigits: 2 }).format(amountPart)} €`
        : part.trim();
    }).join('/');
  }
  const cleaned = text.replace(/€/g, '').replace(/\s/g, '').replace(',', '.');
  const amount = Number.parseFloat(cleaned);
  if (!Number.isFinite(amount)) return raw;
  return new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' }).format(amount);
}
