import { Clinician } from './availabilityClient';

type Props = {
  clinicians: Clinician[];
  selectedId: string;
  onSelect: (id: string) => void;
};

export function AdminClinicianPicker({ clinicians, selectedId, onSelect }: Props) {
  const selected = clinicians.find((c) => c.id === selectedId);
  return (
    <div className="card cluster">
      <div className="field picker-field">
        <label htmlFor="clin">Clinician</label>
        <select className="select" id="clin" value={selectedId} onChange={(e) => onSelect(e.target.value)}>
          {clinicians.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <span className="badge badge-warning">Admin edit</span>
      {selected && <p className="off">{selected.name} will see this change the next time they open Availability.</p>}
    </div>
  );
}
