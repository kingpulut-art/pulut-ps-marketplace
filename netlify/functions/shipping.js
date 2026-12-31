
// Netlify Function: RajaOngkir API V2
const BASE = (
  process.env.RAJAONGKIR_BASE_URL ||
  "https://rajaongkir.komerce.id/api/v1"
).replace(/\/$/, "");

async function api(path, options = {}) {
  const response = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      key: process.env.RAJAONGKIR_API_KEY,
      ...(options.headers || {})
    }
  });

  const raw = await response.text();
  let data;

  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error("Respons API bukan JSON. Periksa alamat API RajaOngkir.");
  }

  if (!response.ok) {
    throw new Error(
      data.meta?.message || data.message || `API error ${response.status}`
    );
  }

  return data;
}

exports.handler = async (event) => {
  const headers = { "Content-Type": "application/json" };

  if (!process.env.RAJAONGKIR_API_KEY) {
    return {
      statusCode: 503,
      headers,
      body: JSON.stringify({ message: "API Key belum dipasang di Netlify." })
    };
  }

  try {
    if (event.httpMethod === "GET") {
      const search = event.queryStringParameters?.search?.trim();

      if (!search) {
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({ message: "Masukkan nama lokasi." })
        };
      }

      const result = await api(
        `/destination/domestic-destination?search=${encodeURIComponent(search)}&limit=10&offset=0`
      );

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify(result)
      };
    }

    if (event.httpMethod === "POST") {
      const origin = process.env.RAJAONGKIR_ORIGIN_ID;
      const body = JSON.parse(event.body || "{}");
      const { destination, weight, courier } = body;

      if (!origin) throw new Error("ID asal Jasinga belum dipasang.");
      if (!destination || !weight || !courier) {
        throw new Error("Tujuan, berat, dan kurir wajib diisi.");
      }

      const form = new URLSearchParams({
        origin: String(origin),
        destination: String(destination),
        weight: String(Math.ceil(Number(weight))),
        courier: String(courier),
        price: "lowest"
      });

      const result = await api("/calculate/domestic-cost", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded"
        },
        body: form.toString()
      });

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify(result)
      };
    }

    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ message: "Method tidak diizinkan." })
    };

  } catch (error) {
    return {
      statusCode: 502,
      headers,
      body: JSON.stringify({ message: error.message })
    };
  }
};
