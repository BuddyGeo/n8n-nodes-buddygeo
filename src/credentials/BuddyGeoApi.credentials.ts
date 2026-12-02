export interface N8nCredentialProperty {
  displayName: string;
  name: string;
  type: string;
  typeOptions?: Record<string, unknown>;
  default: unknown;
  required?: boolean;
  description?: string;
  placeholder?: string;
}

export class BuddyGeoApi {
  name = 'buddyGeoApi';
  displayName = 'BuddyGeo API';
  documentationUrl = 'https://www.buddygeo.com/docs/authentication';
  properties: N8nCredentialProperty[] = [
    {
      displayName: 'API Key',
      name: 'apiKey',
      type: 'string',
      typeOptions: { password: true },
      default: '',
      required: true,
      placeholder: 'bg_live_...',
      description:
        'BuddyGeo workspace API key from https://www.buddygeo.com/dashboard/keys (2,500 free monthly credits, hard cap by default).',
    },
    {
      displayName: 'API Base URL',
      name: 'baseUrl',
      type: 'string',
      default: 'https://www.buddygeo.com',
      required: false,
      description: 'Override only if targeting a self-hosted BuddyGeo gateway.',
    },
  ];

  authenticate = {
    type: 'generic',
    properties: {
      headers: {
        'X-API-Key': '={{$credentials.apiKey}}',
      },
    },
  };

  test = {
    request: {
      baseURL: '={{$credentials.baseUrl || "https://www.buddygeo.com"}}',
      url: '/v1/usage',
      method: 'GET',
    },
  };
}
