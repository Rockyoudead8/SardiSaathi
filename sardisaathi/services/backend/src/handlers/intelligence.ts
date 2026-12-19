import type { APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2 } from 'aws-lambda';
import { extractAuthContext, requireAuth } from '../lib/auth.js';
import {KNOWN_AREAS} from '../lib/config.js';
import { Errors } from '../lib/errors.js';
import { getRouteKey, handleError, jsonResponse } from '../lib/http.js';
import { getDefaultRuntime, type BackendRuntime } from './runtime.js';

export function buildIntelligenceHandler(runtime: BackendRuntime) {
  return async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyStructuredResultV2> => {
    const requestId = event.requestContext.requestId;
    try {
      const auth = extractAuthContext(event, runtime.config);
      const route = getRouteKey(event);
      if (route === 'GET /session') {
        requireAuth(auth);
        return jsonResponse(200, { role: auth.role, userId: auth.userId });
      }
      const areaId =
        event.pathParameters?.areaId ??
        event.queryStringParameters?.areaId ??
        'delhi-north-demo';

      if (!Object.hasOwn(KNOWN_AREAS,areaId)) throw Errors.validation('Choose a supported area');
      if (route.includes('/intelligence/overview')) {
        const includeSummary = event.queryStringParameters?.includeSummary === 'true';
        return jsonResponse(
          200,
          await runtime.intelligence.getOverview(areaId, auth, { includeSummary }),
        );
      }
      if (route.includes('/intelligence/weather')) {
        return jsonResponse(200, await runtime.intelligence.getWeather(areaId));
      }
      if (route.includes('/intelligence/alerts')) {
        return jsonResponse(200, await runtime.intelligence.getAlerts(areaId));
      }
      if (route.includes('/intelligence/risk-map') || route.includes('/intelligence/map')) {
        return jsonResponse(200, await runtime.intelligence.getRiskMap(areaId, auth));
      }
      if (route.includes('/intelligence/resource-gaps')) {
        return jsonResponse(200, await runtime.intelligence.getResourceGaps(areaId));
      }
      if (route.includes('/intelligence/areas/')) {
        const overview = await runtime.intelligence.getOverview(areaId, auth);
        return jsonResponse(200, {
          areaId: overview.areaId,
          areaLabel: overview.areaLabel,
          updatedAt: overview.updatedAt,
          incidentSummary: overview.incidentSummary,
          shelterSummary: overview.shelterSummary,
          resourceGaps: overview.resourceGaps,
          volunteerReadiness: overview.volunteerReadiness,
        });
      }

      throw Errors.notFound(`Unknown intelligence route: ${route}`);
    } catch (err) {
      return handleError(err, requestId);
    }
  };
}

export const handler = (event: APIGatewayProxyEventV2) =>
  buildIntelligenceHandler(getDefaultRuntime())(event);
