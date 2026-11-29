<script lang="ts">
import { recomputeTravelTimes } from '#lib/apartments.remote.ts';
import ErrorMessage from '#lib/components/ErrorMessage.svelte';
import * as Alert from '#lib/components/ui/alert/index.ts';
import { Button } from '#lib/components/ui/button/index.ts';
import type { ApartmentId } from '#lib/server/db/schema/public/Apartment.ts';
import { signInOnExpiredSession } from '#lib/signInOnExpiredSession.ts';

interface Props {
  id: ApartmentId;
  missing: string[];
}

const { id, missing }: Props = $props();

const LIST_FORMAT = new Intl.ListFormat('en-US');

const isRecalculating = $derived(recomputeTravelTimes.pending > 0);
const firstFormError = $derived(recomputeTravelTimes.fields.allIssues()?.[0]);
</script>

<Alert.Root role="status" class="mb-4 border-yellow-600 bg-yellow-950/50 text-base">
  <Alert.Title>Some travel times are missing</Alert.Title>
  <Alert.Description class="text-base">
    <p>
      {LIST_FORMAT.format(missing)}
      {missing.length === 1 ? 'is' : 'are'}
      new or changed since these were calculated.
    </p>
    <form {...recomputeTravelTimes.enhance(signInOnExpiredSession)} class="mt-3">
      <input {...recomputeTravelTimes.fields.id.as('hidden', String(id))}>
      <Button type="submit" disabled={isRecalculating}>
        {isRecalculating ? 'Recalculating…' : 'Recalculate all travel times'}
      </Button>
    </form>
    {#if firstFormError && !isRecalculating}
      <ErrorMessage message={firstFormError.message} />
    {/if}
  </Alert.Description>
</Alert.Root>
