import { getAddress, isAddress } from 'ethers/lib/utils';
import { ccipRequest, createPublicClient, http } from 'viem';
import { mainnet } from 'viem/chains';
import { normalize } from 'viem/ens';

import { VITE_FE_ALCHEMY_API_KEY } from '../../config/env';

// Resolves an ENS name on mainnet via the Universal Resolver. Addresses are
// returned as-is (checksummed). Returns null if the name is invalid or doesn't
// resolve, and throws if the RPC or an offchain gateway couldn't be reached.
export const resolveEnsAddress = async (
  nameOrAddress: string,
  alchemyApiKey: string = VITE_FE_ALCHEMY_API_KEY
): Promise<string | null> => {
  if (isAddress(nameOrAddress)) return getAddress(nameOrAddress);

  let name: string;
  try {
    name = normalize(nameOrAddress);
  } catch {
    return null;
  }

  // viem reports a failed gateway request as null, the same as a name that
  // doesn't resolve. The ensNames cron renames profiles whose name doesn't
  // resolve, so we have to tell the two apart.
  let gatewayError: unknown;
  const client = createPublicClient({
    chain: mainnet,
    transport: http(`https://eth-mainnet.g.alchemy.com/v2/${alchemyApiKey}`),
    ccipRead: {
      request: async params => {
        try {
          return await ccipRequest(params);
        } catch (e) {
          gatewayError = e;
          throw e;
        }
      },
    },
  });

  const address = await client.getEnsAddress({ name });
  if (!address && gatewayError) throw gatewayError;
  return address;
};
