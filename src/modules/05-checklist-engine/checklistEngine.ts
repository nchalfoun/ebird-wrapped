import type {
  Checklist,
  ChecklistConflictField,
  ChecklistConflictObservation,
  ChecklistInconsistency,
  NormalizedObservation,
  ResolvedTaxon
} from '../../types/data-spec';

export interface ChecklistEngineResult {
  checklistsMap: Map<string, Checklist>;
  inconsistencies: ChecklistInconsistency[];
  activeDatesSorted: string[];
  availableYearsDesc: number[];
}

const CHECKLIST_CONFLICT_FIELDS: readonly ChecklistConflictField[] = [
  'date',
  'timeRaw',
  'locationId',
  'protocol',
  'durationMinutes',
  'distanceKm',
  'allObsReported'
];

function extractChecklistFieldString(
  obs: NormalizedObservation,
  field: ChecklistConflictField
): string | null {
  switch (field) {
    case 'date':
      return obs.date ? obs.date : null;
    case 'timeRaw':
      return obs.timeRaw ? obs.timeRaw : null;
    case 'locationId':
      return obs.locationId && obs.locationId !== 'Unspecified Location'
        ? obs.locationId
        : null;
    case 'protocol':
      return obs.protocol ? obs.protocol : null;
    case 'durationMinutes':
      return obs.durationMinutes !== null ? String(obs.durationMinutes) : null;
    case 'distanceKm':
      return obs.distanceKm !== null ? String(obs.distanceKm) : null;
    case 'allObsReported':
      return obs.allObsReported !== null ? String(obs.allObsReported) : null;
  }
}

/**
 * Module 05: Checklist Engine
 * Reconstructs unique field checklists strictly by Submission ID.
 *
 * Strict Intra-Checklist Conflict Rule:
 * When records belonging to the same Submission ID contain inconsistent checklist-level values,
 * all observed (rowId, value) pairs are preserved for diagnosis, an explicit warning is generated
 * in `inconsistencies`, `hasMetadataConflict` is set to true, and an arbitrary value is NEVER
 * silently selected (the conflicted field is nullified or marked `'CONFLICT'`).
 */
export function buildChecklists(
  observations: NormalizedObservation[],
  taxonCatalog: Map<string, ResolvedTaxon>
): ChecklistEngineResult {
  const rowsBySubmissionId = new Map<string, NormalizedObservation[]>();
  for (const obs of observations) {
    const bucket = rowsBySubmissionId.get(obs.submissionId);
    if (bucket) {
      bucket.push(obs);
    } else {
      rowsBySubmissionId.set(obs.submissionId, [obs]);
    }
  }

  const checklistsMap = new Map<string, Checklist>();
  const inconsistencies: ChecklistInconsistency[] = [];
  const activeDatesSet = new Set<string>();
  const yearsSet = new Set<number>();

  for (const [submissionId, rows] of rowsBySubmissionId.entries()) {
    const uniqueNormalizedTaxa = new Set<string>();
    const uniqueSpeciesBinomials = new Set<string>();
    const observationRowIds: number[] = [];
    let hasMedia = false;

    for (const obs of rows) {
      observationRowIds.push(obs.rowId);
      if (obs.normalizedScientificName) {
        uniqueNormalizedTaxa.add(obs.normalizedScientificName);
        const resolvedTaxon = taxonCatalog.get(obs.normalizedScientificName);
        if (resolvedTaxon?.speciesBinomial) {
          uniqueSpeciesBinomials.add(resolvedTaxon.speciesBinomial);
        }
      }
      if (obs.mlCatalogNumbers.length > 0) {
        hasMedia = true;
      }
    }

    const conflictingFields: Partial<
      Record<ChecklistConflictField, ChecklistConflictObservation[]>
    > = {};

    for (const field of CHECKLIST_CONFLICT_FIELDS) {
      const observedEntries: ChecklistConflictObservation[] = [];
      const distinctValues = new Set<string>();

      for (const obs of rows) {
        const val = extractChecklistFieldString(obs, field);
        if (val !== null) {
          observedEntries.push({ rowId: obs.rowId, value: val });
          distinctValues.add(val);
        }
      }

      if (distinctValues.size > 1) {
        conflictingFields[field] = observedEntries;
        const distinctList = Array.from(distinctValues).join(' vs. ');
        inconsistencies.push({
          submissionId,
          field,
          observedValues: observedEntries,
          warningMessage: `Checklist ${submissionId} has inconsistent "${field}" values across rows (${distinctList}). Conflicted value was not arbitrarily selected.`
        });
      }
    }

    const hasMetadataConflict = Object.keys(conflictingFields).length > 0;

    // Resolve consensus (non-conflicting) values across rows
    const firstWithDate = rows.find((r) => Boolean(r.date));
    const date = conflictingFields.date ? '' : (firstWithDate?.date ?? '');
    const year = conflictingFields.date ? null : (firstWithDate?.year ?? null);
    const month = conflictingFields.date ? null : (firstWithDate?.month ?? null);

    if (date) {
      activeDatesSet.add(date);
    }
    if (year !== null) {
      yearsSet.add(year);
    }

    const firstWithTime = rows.find((r) => r.startTimeMinutes !== null || Boolean(r.timeRaw));
    const timeRaw = conflictingFields.timeRaw ? null : (firstWithTime?.timeRaw ?? null);
    const startTimeMinutes = conflictingFields.timeRaw
      ? null
      : (firstWithTime?.startTimeMinutes ?? null);

    const firstWithProtocol = rows.find((r) => r.protocol !== null);
    const protocolRaw = conflictingFields.protocol
      ? null
      : (firstWithProtocol?.protocolRaw ?? null);
    const protocol = conflictingFields.protocol ? null : (firstWithProtocol?.protocol ?? null);

    const firstWithDuration = rows.find((r) => r.durationMinutes !== null);
    const durationMinutes = conflictingFields.durationMinutes
      ? null
      : (firstWithDuration?.durationMinutes ?? null);

    const firstWithDistance = rows.find((r) => r.distanceKm !== null);
    const distanceKm = conflictingFields.distanceKm
      ? null
      : (firstWithDistance?.distanceKm ?? null);

    const firstWithArea = rows.find((r) => r.areaHa !== null);
    const areaHa = firstWithArea?.areaHa ?? null;

    const firstWithAllObs = rows.find((r) => r.allObsReported !== null);
    const allObsReported = conflictingFields.allObsReported
      ? null
      : (firstWithAllObs?.allObsReported ?? null);

    const firstWithObservers = rows.find((r) => r.observersCount !== null);
    const observersCount = firstWithObservers?.observersCount ?? null;

    const firstWithLocation =
      rows.find((r) => r.locationName !== 'Unspecified Location') ?? rows[0];
    const locationId = conflictingFields.locationId
      ? 'CONFLICT'
      : (firstWithLocation?.locationId ?? 'Unspecified Location');
    const locationName = conflictingFields.locationId
      ? 'CONFLICT'
      : (firstWithLocation?.locationName ?? 'Unspecified Location');

    const firstWithGeo = rows.find((r) => Boolean(r.stateProvince || r.countryCode)) ?? rows[0];
    const stateProvince = conflictingFields.locationId
      ? null
      : (firstWithGeo?.stateProvince ?? null);
    const countryCode = conflictingFields.locationId
      ? null
      : (firstWithGeo?.countryCode ?? null);
    const countryName = conflictingFields.locationId
      ? null
      : (firstWithGeo?.countryName ?? null);
    const county = conflictingFields.locationId ? null : (firstWithGeo?.county ?? null);

    checklistsMap.set(submissionId, {
      submissionId,
      date,
      year,
      month,
      timeRaw,
      startTimeMinutes,
      protocolRaw,
      protocol,
      durationMinutes,
      distanceKm,
      areaHa,
      allObsReported,
      observersCount,
      locationId,
      locationName,
      stateProvince,
      countryCode,
      countryName,
      county,
      observationRowIds,
      uniqueNormalizedTaxa,
      uniqueSpeciesBinomials,
      hasMedia,
      hasMetadataConflict,
      conflictingFields
    });
  }

  const activeDatesSorted = Array.from(activeDatesSet).sort();
  const availableYearsDesc = Array.from(yearsSet).sort((a, b) => b - a);

  return {
    checklistsMap,
    inconsistencies,
    activeDatesSorted,
    availableYearsDesc
  };
}
