import { resolveEnsAddress } from '../src/utils/viem/ens';

import { BE_ALCHEMY_API_KEY } from './config';

export const isValidENS = async (name: string, address?: string) => {
  const resolvedAddress = await resolveEnsAddress(name, BE_ALCHEMY_API_KEY);
  if (
    !resolvedAddress ||
    resolvedAddress.toLowerCase() !== address?.toLowerCase()
  ) {
    return false;
  }
  return true;
};
