import { permanentRedirect } from 'next/navigation';

/** Permanent alias: /ancient-texts was renamed to /ancient. */
export default function AncientTextsRedirect() {
  permanentRedirect('/ancient');
}
