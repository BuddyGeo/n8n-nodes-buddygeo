interface N8nExecutionContext {
  getInputData(): Array<{ json: Record<string, unknown> }>;
  getNodeParameter(name: string, itemIndex: number, fallback?: unknown): unknown;
  getCredentials(name: string): Promise<{ apiKey?: string; baseUrl?: string }>;
  continueOnFail(): boolean;
  helpers: {
    httpRequest(options: {
      method: 'GET' | 'POST';
      url: string;
      headers: Record<string, string>;
      qs?: Record<string, string>;
      body?: Record<string, unknown>;
      json?: boolean;
    }): Promise<unknown>;
  };
}

export class BuddyGeo {
  description = {
    displayName: 'BuddyGeo',
    name: 'buddyGeo',
    icon: 'file:buddygeo.svg',
    group: ['transform'],
    version: 1,
    subtitle: '={{$parameter["operation"]}}',
    description:
      'OpenStreetMap geocoding, Cascade AI messy-address repair, Natural Language Spatial Q&A, Valhalla routing & drive-time isochrones.',
    defaults: {
      name: 'BuddyGeo',
    },
    inputs: ['main'],
    outputs: ['main'],
    usableAsTool: true,
    credentials: [
      {
        name: 'buddyGeoApi',
        required: true,
      },
    ],
    properties: [
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        options: [
          {
            name: 'AI Clean & Geocode Messy Address',
            value: 'cleanGeocode',
            description:
              'Repair messy delivery notes/typos, extract buzzer/unit instructions, and verify against OSM',
            action: 'Clean and geocode a messy address',
          },
          {
            name: 'AI Spatial Q&A',
            value: 'ask',
            description:
              'Answer plain-English spatial questions over addresses, routes, and drive-time zones',
            action: 'Ask a spatial question',
          },
          {
            name: 'Forward Geocode',
            value: 'search',
            description: 'Convert an address or place name into verified WGS84 coordinates',
            action: 'Forward geocode an address',
          },
          {
            name: 'Reverse Geocode',
            value: 'reverse',
            description: 'Convert latitude and longitude into the nearest street address',
            action: 'Reverse geocode coordinates',
          },
          {
            name: 'Drive-Time Isochrone',
            value: 'isochrone',
            description: 'Compute real drive, cycle, or walk travel-time polygons via Valhalla',
            action: 'Compute a travel-time isochrone',
          },
          {
            name: 'Calculate Route',
            value: 'route',
            description: 'Compute turn-by-turn road, bike, or walk route distance & ETA',
            action: 'Calculate a road route',
          },
          {
            name: 'Check Credit Usage',
            value: 'usage',
            description: 'Inspect remaining monthly spatial credits, AI actions, and rate limit',
            action: 'Check workspace usage',
          },
        ],
        default: 'cleanGeocode',
      },
      // cleanGeocode + search shared address input
      {
        displayName: 'Address / Query',
        name: 'query',
        type: 'string',
        default: '',
        required: true,
        placeholder: 'Attn: Sarah, Unit 4B, 290 bremnr blvd tornto ON, ring #12',
        displayOptions: {
          show: {
            operation: ['cleanGeocode', 'search'],
          },
        },
      },
      {
        displayName: 'Country Code (ISO-2)',
        name: 'country',
        type: 'string',
        default: '',
        placeholder: 'ca',
        description: 'Optional ISO 3166-1 alpha-2 country hint (e.g. us, ca, gb)',
        displayOptions: {
          show: {
            operation: ['cleanGeocode', 'search', 'ask'],
          },
        },
      },
      {
        displayName: 'Enable AI Repair on Miss',
        name: 'aiRepair',
        type: 'boolean',
        default: false,
        displayOptions: {
          show: {
            operation: ['search'],
          },
        },
      },
      {
        displayName: 'Limit',
        name: 'limit',
        type: 'number',
        default: 5,
        typeOptions: { minValue: 1, maxValue: 10 },
        displayOptions: {
          show: {
            operation: ['search'],
          },
        },
      },
      // Spatial Q&A
      {
        displayName: 'Spatial Question',
        name: 'question',
        type: 'string',
        default: '',
        required: true,
        placeholder: 'Which of these stores are within a 15-minute drive of CN Tower?',
        displayOptions: {
          show: {
            operation: ['ask'],
          },
        },
      },
      {
        displayName: 'Inline Points (JSON Array)',
        name: 'pointsJson',
        type: 'string',
        default: '',
        description: 'Optional JSON array of up to 200 points ({ id, label, address | lat, lon })',
        displayOptions: {
          show: {
            operation: ['ask'],
          },
        },
      },
      // Reverse + Isochrone + Route coordinates
      {
        displayName: 'Latitude',
        name: 'lat',
        type: 'number',
        default: 43.6426,
        required: true,
        displayOptions: {
          show: {
            operation: ['reverse', 'isochrone', 'route'],
          },
        },
      },
      {
        displayName: 'Longitude',
        name: 'lon',
        type: 'number',
        default: -79.3871,
        required: true,
        displayOptions: {
          show: {
            operation: ['reverse', 'isochrone', 'route'],
          },
        },
      },
      {
        displayName: 'Destination Latitude',
        name: 'destLat',
        type: 'number',
        default: 43.6532,
        required: true,
        displayOptions: {
          show: {
            operation: ['route'],
          },
        },
      },
      {
        displayName: 'Destination Longitude',
        name: 'destLon',
        type: 'number',
        default: -79.3832,
        required: true,
        displayOptions: {
          show: {
            operation: ['route'],
          },
        },
      },
      {
        displayName: 'Travel Profile',
        name: 'profile',
        type: 'options',
        options: [
          { name: 'Drive', value: 'drive' },
          { name: 'Cycle', value: 'cycle' },
          { name: 'Walk', value: 'walk' },
        ],
        default: 'drive',
        displayOptions: {
          show: {
            operation: ['isochrone', 'route'],
          },
        },
      },
      {
        displayName: 'Contour Minutes (comma-separated)',
        name: 'minutesCsv',
        type: 'string',
        default: '5,10,15',
        displayOptions: {
          show: {
            operation: ['isochrone'],
          },
        },
      },
    ],
  };

  async execute(this: N8nExecutionContext) {
    const items = this.getInputData();
    const creds = await this.getCredentials('buddyGeoApi');
    const apiKey = String(creds?.apiKey ?? '').trim();
    const baseUrl = String(creds?.baseUrl || 'https://www.buddygeo.com').replace(
      /\/+$/,
      '',
    );

    if (!apiKey) {
      throw new Error(
        'BuddyGeo API key is missing. Configure the BuddyGeo API credential first.',
      );
    }

    const headers = {
      'X-API-Key': apiKey,
      Accept: 'application/json',
    };

    const returnData: Array<{
      json: Record<string, unknown>;
      pairedItem: { item: number };
    }> = [];

    for (let i = 0; i < items.length; i++) {
      try {
        const operation = String(this.getNodeParameter('operation', i));
        let response: unknown;

        if (operation === 'cleanGeocode') {
          const q = String(this.getNodeParameter('query', i) ?? '');
          const country = String(this.getNodeParameter('country', i, '') ?? '').trim();
          response = await this.helpers.httpRequest({
            method: 'POST',
            url: `${baseUrl}/v1/ai/clean-geocode`,
            headers: { ...headers, 'Content-Type': 'application/json' },
            body: {
              q,
              return_notes: true,
              ...(country ? { country } : {}),
            },
            json: true,
          });
        } else if (operation === 'ask') {
          const question = String(this.getNodeParameter('question', i) ?? '');
          const country = String(this.getNodeParameter('country', i, '') ?? '').trim();
          const pointsRaw = String(
            this.getNodeParameter('pointsJson', i, '') ?? '',
          ).trim();
          const points = pointsRaw ? JSON.parse(pointsRaw) : undefined;
          response = await this.helpers.httpRequest({
            method: 'POST',
            url: `${baseUrl}/v1/ai/ask`,
            headers: { ...headers, 'Content-Type': 'application/json' },
            body: {
              question,
              ...(Array.isArray(points) ? { points } : {}),
              ...(country ? { country } : {}),
            },
            json: true,
          });
        } else if (operation === 'search') {
          const q = String(this.getNodeParameter('query', i) ?? '');
          const country = String(this.getNodeParameter('country', i, '') ?? '').trim();
          const limit = Number(this.getNodeParameter('limit', i, 5));
          const aiRepair = Boolean(this.getNodeParameter('aiRepair', i, false));
          const qs: Record<string, string> = { q, limit: String(limit) };
          if (country) qs.country = country;
          if (aiRepair) qs.ai_repair = 'true';
          response = await this.helpers.httpRequest({
            method: 'GET',
            url: `${baseUrl}/v1/search`,
            headers,
            qs,
            json: true,
          });
        } else if (operation === 'reverse') {
          const lat = Number(this.getNodeParameter('lat', i));
          const lon = Number(this.getNodeParameter('lon', i));
          response = await this.helpers.httpRequest({
            method: 'GET',
            url: `${baseUrl}/v1/reverse`,
            headers,
            qs: { lat: String(lat), lon: String(lon) },
            json: true,
          });
        } else if (operation === 'isochrone') {
          const lat = Number(this.getNodeParameter('lat', i));
          const lon = Number(this.getNodeParameter('lon', i));
          const profile = String(this.getNodeParameter('profile', i, 'drive'));
          const minutesCsv = String(
            this.getNodeParameter('minutesCsv', i, '5,10,15'),
          );
          const minutes = minutesCsv
            .split(',')
            .map((s) => Number(s.trim()))
            .filter((n) => Number.isFinite(n) && n > 0);
          response = await this.helpers.httpRequest({
            method: 'POST',
            url: `${baseUrl}/v1/isochrone`,
            headers: { ...headers, 'Content-Type': 'application/json' },
            body: {
              origin: { lat, lon },
              minutes: minutes.length > 0 ? minutes : [5, 10, 15],
              profile,
            },
            json: true,
          });
        } else if (operation === 'route') {
          const lat = Number(this.getNodeParameter('lat', i));
          const lon = Number(this.getNodeParameter('lon', i));
          const destLat = Number(this.getNodeParameter('destLat', i));
          const destLon = Number(this.getNodeParameter('destLon', i));
          const profile = String(this.getNodeParameter('profile', i, 'drive'));
          response = await this.helpers.httpRequest({
            method: 'POST',
            url: `${baseUrl}/v1/route`,
            headers: { ...headers, 'Content-Type': 'application/json' },
            body: {
              origin: { lat, lon },
              destination: { lat: destLat, lon: destLon },
              profile,
            },
            json: true,
          });
        } else if (operation === 'usage') {
          response = await this.helpers.httpRequest({
            method: 'GET',
            url: `${baseUrl}/v1/usage`,
            headers,
            json: true,
          });
        } else {
          throw new Error(`Unsupported BuddyGeo operation: ${operation}`);
        }

        const json =
          response && typeof response === 'object' && !Array.isArray(response)
            ? (response as Record<string, unknown>)
            : { data: response };

        returnData.push({ json, pairedItem: { item: i } });
      } catch (err) {
        if (this.continueOnFail()) {
          returnData.push({
            json: {
              error: err instanceof Error ? err.message : String(err),
            },
            pairedItem: { item: i },
          });
          continue;
        }
        throw err;
      }
    }

    return [returnData];
  }
}
