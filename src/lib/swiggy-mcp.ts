import type { McpIntegrationStatus, MenuItem, Restaurant } from '@/types';

/**
 * Swiggy MCP Integration Layer (Clean Adapter with Documented Placeholders)
 *
 * IMPORTANT HONESTY NOTE:
 * No Swiggy MCP server credentials, endpoint URLs, or live MCP tools are available
 * in this development environment. Therefore this adapter:
 *   1. Does NOT invent MCP endpoints or tool names.
 *   2. Does NOT fabricate live API responses.
 *   3. Gracefully falls back to the clearly labelled seeded demonstration dataset.
 *
 * To connect a real Swiggy MCP server later:
 *   - Set `SWIGGY_MCP_SERVER_URL` and `SWIGGY_MCP_API_KEY` in server-side `.env.local`
 *     (never expose credentials in `NEXT_PUBLIC_*` frontend variables).
 *   - Replace the fallback branch inside `discoverRestaurantsViaMcp` / `fetchMenuViaMcp`
 *     with calls to the official verified Swiggy MCP client tools.
 */

export function getSwiggyMcpStatus(): McpIntegrationStatus {
  const serverUrl = process.env.SWIGGY_MCP_SERVER_URL;
  const apiKey = process.env.SWIGGY_MCP_API_KEY;
  const configured = Boolean(serverUrl && apiKey);

  return {
    configured,
    live: false, // Becomes true only after a verified live MCP handshake succeeds
    provider: 'swiggy-mcp',
    activeDataSource: 'demo',
    message: configured
      ? 'MCP environment variables detected, but no verified Swiggy MCP client is wired in this prototype. Falling back to seeded demo data.'
      : 'Swiggy MCP credentials are not configured in this environment. Using clearly labelled seeded demonstration data.',
    checkedAt: new Date().toISOString(),
  };
}

export async function discoverRestaurantsViaMcp(
  _campusId: string,
  fallbackRestaurants: Restaurant[]
): Promise<{ restaurants: Restaurant[]; status: McpIntegrationStatus }> {
  const status = getSwiggyMcpStatus();
  // Graceful fallback until official MCP tool names and credentials are supplied.
  return {
    restaurants: fallbackRestaurants,
    status,
  };
}

export async function fetchMenuViaMcp(
  restaurantId: string,
  fallbackItems: MenuItem[]
): Promise<{ items: MenuItem[]; status: McpIntegrationStatus }> {
  const status = getSwiggyMcpStatus();
  return {
    items: fallbackItems.filter((item) => item.restaurantId === restaurantId),
    status,
  };
}
