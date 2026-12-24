import { isAddress } from 'ethers/lib/utils';
import { DateTime } from 'luxon';
import { z } from 'zod';

import { resolveEnsAddress } from '../../utils/viem/ens';

// forms show a failed lookup the same way as a name that doesn't resolve
const resolveOrNull = (nameOrAddress: string) =>
  resolveEnsAddress(nameOrAddress).catch(() => null);

export const isValidENS = async (name: string, address?: string) => {
  const resolvedAddress = await resolveOrNull(name);
  if (
    !resolvedAddress ||
    resolvedAddress.toLowerCase() !== address?.toLowerCase()
  ) {
    return false;
  }
  return true;
};

export const zStringISODateUTC = z
  .string()
  .transform(s => DateTime.fromISO(s, { zone: 'utc' }))
  .superRefine((dt, ctx) => {
    if (!dt.isValid)
      ctx.addIssue({
        code: z.ZodIssueCode.invalid_date,
        message: `invalid datetime: ${dt.invalidExplanation}`,
      });
  });

export const zEthAddress = z
  .string()
  // refine first so malformed input is reported as an invalid address instead
  // of being looked up as an ENS name
  .refine(s => s.endsWith('.eth') || isAddress(s), 'Address is invalid')
  .transform(resolveOrNull)
  .refine(s => s, 'unresolved ENS name')
  // the falsy case is unreachable, but required for soundness
  .transform(s => (s ? s.toLowerCase() : ''));

export const zEthAddressOnly = z
  .string()
  .refine(s => isAddress(s), 'Address is invalid')
  .transform(s => s.toLowerCase());

export const zUsername = z
  .string()
  .max(42)
  .transform(val => val.trim())
  .refine(val => val.length >= 3, 'Name must contain at least 3 characters');

export const zDescription = z
  .union([z.literal(''), z.string().min(3).max(160)])
  .optional();

const url = z
  .string()
  .url({
    message: 'Invalid URL format',
  })
  .max(255);

const prohibitedWebsites = [
  'twitter.com',
  'x.com',
  'github.com',
  'linkedin.com',
  'coordinape.com',
  'www.coordinape.com',
  'colinks.coordinape.com',
  'colinks.xyz',
  'www.colinks.xyz',
];

const isProhibitedWebsite = (url: string) =>
  prohibitedWebsites.some(prohibitedWebsite =>
    url.replace(/^https?:\/\//, '').startsWith(prohibitedWebsite)
  );

const optionalUrl = z.union([url.nullish(), z.literal('')]);
export const zWebsite = optionalUrl.refine(
  url => !url || !isProhibitedWebsite(url.toLowerCase()),
  {
    message: 'URLs containing that domain are not allowed',
  }
);

export const zCircleName = z
  .string()
  .max(255)
  .transform(val => val.trim())
  .refine(val => val.length >= 3);
