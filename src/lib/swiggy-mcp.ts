import type { McpIntegrationStatus, MenuItem, Restaurant } from '@/types';

/**
 * Swiggy MCP Integration Layer (Clean Adapter with Documented Placeholders)
 *
 * STATUS: OFFLINE / FALLBACK ACTIVE
 * - Implemented: Status introspection, graceful fallback interface for restaurant
 *   discovery and menu lookup.
 * - Not live: No Swiggy MCP server URL, API credentials, or verified MCP tool names
 *   are available in this environment. No endpoints or responses are fabricated.
 */

export function getSwiggyMcpStatus(
  activeMode: 'demo' | 'manual' = 'demo'
): McpIntegrationStatus {
  const serverUrl = process.env.SWIGGY_MCP_SERVER_URL;
  const apiKey = process.env.SWIGGY_MCP_API_KEY;
  const configured = Boolean(serverUrl && apiKey);

  const missingRequirements: string[] = [];
  if (!serverUrl) missingRequirements.push('SWIGGY_MCP_SERVER_URL env variable');
  if (!apiKey) missingRequirements.push('SWIGGY_MCP_API_KEY env variable');
  missingRequirements.push('Verified Swiggy MCP client tool names and schema bindings');

  return {
    configured,
    live: false,
    provider: 'swiggy-mcp',
    activeDataSource: activeMode,
    message: configured
      ? 'MCP env variables detected, but no verified Swiggy MCP client handshake is implemented yet. Falling back safely to local data.'
      : `Swiggy MCP is offline (missing credentials/endpoint). CampusCrave is using ${
          activeMode === 'demo' ? 'seeded Demo Mode data' : 'your Manual Mode campus data'
        }.`,
    missingRequirements,
    checkedAt: new Date().toISOString(),
  };
}

export async function discoverRestaurantsViaMcp(
  _campusId: string,
  fallbackRestaurants: Restaurant[],
  activeMode: 'demo' | 'manual' = 'demo'
): Promise<{ restaurants: Restaurant[]; status: McpIntegrationStatus }> {
  return {
    restaurants: fallbackRestaurants,
    status: getSwiggyMcpStatus(activeMode),
  };
}

export async function fetchMenuViaMcp(
  restaurantId: string,
  fallbackItems: MenuItem[],
  activeMode: 'demo' | 'manual' = 'demo'
): Promise<{ items: MenuItem[]; status: McpIntegrationStatus }> {
  return {
    items: fallbackItems.filter((item) => item.restaurantId === restaurantId),
    status: getSwiggyMcpStatus(activeMode),
  };
}
