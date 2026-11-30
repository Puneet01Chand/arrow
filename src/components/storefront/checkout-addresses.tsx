'use client';
import { displayPhone } from '@/lib/phone-country';
import { useEffect, useRef, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import type { CheckoutDetails, OrderCustomer } from '@/types/local-store';
import type { SavedAddress } from '@/lib/customer-addresses';
import { DetailsForm } from './checkout-details-form';
async function addressesRequest(body?: object, signal?: AbortSignal): Promise<SavedAddress[]> {
  const response = await fetch('/api/customer/addresses', { method: body ? 'POST' : 'GET', credentials: 'same-origin', cache: 'no-store', signal, ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) });
  const data = await response.json();
  if (!response.ok || !Array.isArray(data.addresses)) throw new Error(data.error ?? 'Unable to load saved addresses. Please retry.');
  return data.addresses;
}
export function CheckoutAddresses({ customer, initial, disabled, onContinue }: { customer: OrderCustomer | null; initial?: CheckoutDetails; disabled: boolean; onContinue: (details: CheckoutDetails) => void }) {
  const [book, setBook] = useState<{ uid: string; addresses: SavedAddress[] } | null>(null);
  const [editor, setEditor] = useState<{ id?: string; details?: CheckoutDetails } | null>(null);
  const [save, setSave] = useState(true), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const [retry, setRetry] = useState(0), [loaded, setLoaded] = useState(false);
  const operation = useRef(false), readVersion = useRef(0);
  const uid = customer?.uid;
  useEffect(() => {
    if (!uid) return;
    const controller = new AbortController();
    const version = ++readVersion.current;
    void addressesRequest(undefined, controller.signal)
      .then((addresses) => {
        if (!controller.signal.aborted && version === readVersion.current) {
          setBook({ uid, addresses });
          setLoaded(true);
          setError('');
        }
      })
      .catch((failure) => {
        if (!controller.signal.aborted && version === readVersion.current) {
          setError(failure instanceof Error ? failure.message : 'Unable to load addresses.');
          setLoaded(true);
        }
      });
    return () => controller.abort();
  }, [uid, retry]);
  const addresses = book && book.uid === uid ? book.addresses : [];
  const locked = disabled || busy || (!!uid && !loaded);
  async function submit(details: CheckoutDetails) {
    if (locked || operation.current || !uid) return;
    operation.current = true;
    readVersion.current++;
    setError('');
    setBusy(true);
    try {
      if (save || editor?.id) {
        const addresses = await addressesRequest({ action: 'save', ...(editor?.id ? { id: editor.id } : {}), details });
        setBook({ uid, addresses });
        setEditor(null);
      }
      onContinue(details);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Address could not be saved.');
    } finally {
      operation.current = false;
      setBusy(false);
      setLoaded(true);
    }
  }
  async function remove(id: string) {
    if (locked || operation.current || !uid) return;
    operation.current = true;
    readVersion.current++;
    setBusy(true);
    setError('');
    try {
      setBook({ uid, addresses: await addressesRequest({ action: 'delete', id }) });
      if (editor?.id === id) setEditor(null);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Address could not be deleted.');
    } finally {
      operation.current = false;
      setBusy(false);
      setLoaded(true);
    }
  }
  return (
    <div className="book">
      {uid && !loaded && (
        <p role="status" className="co__muted">
          Loading your saved addresses…
        </p>
      )}
      {addresses.length > 0 && (
        <>
          <div className="book__head">
            <h3 className="book__title">Saved addresses</h3>
            <button type="button" className="link book__add" disabled={locked} onClick={() => { setEditor({}); setSave(true); }}>
              <Plus size={15} aria-hidden="true" />
              Add new
            </button>
          </div>
          <ul className="book__list">
            {addresses.map(({ id, details }) => (
              <li key={id} className="book-card">
                <address className="book-card__text">
                  <strong>
                    {details.firstName} {details.lastName}
                  </strong>
                  <span>{details.address}</span>
                  <span>
                    {details.city}, {details.region} {details.postalCode}
                  </span>
                  <span>{displayPhone(details.phone)}</span>
                </address>
                <div className="book-card__actions">
                  <button type="button" className="btn btn--primary btn--sm" disabled={locked} onClick={() => onContinue(details)}>
                    Use this address
                  </button>
                  <button type="button" className="tool-btn book-card__icon" disabled={locked} aria-label={`Edit address at ${details.address}`} onClick={() => { setEditor({ id, details }); setSave(true); }}>
                    <Pencil size={14} aria-hidden="true" />
                    Edit
                  </button>
                  <button type="button" className="tool-btn book-card__icon" disabled={locked} aria-label={`Delete address at ${details.address}`} onClick={() => void remove(id)}>
                    <Trash2 size={14} aria-hidden="true" />
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      {(editor || !addresses.length) && (
        <div className="book__editor">
          <div className="book__head">
            <h3 className="book__title">{editor?.id ? 'Edit address' : addresses.length ? 'New address' : 'Where should we deliver?'}</h3>
            {addresses.length > 0 && (
              <button className="link" type="button" disabled={locked} onClick={() => setEditor(null)}>
                Cancel
              </button>
            )}
          </div>
          <DetailsForm
            key={editor?.id ?? (editor ? 'new' : 'initial')}
            customer={customer}
            initial={editor ? editor.details : initial}
            disabled={locked || (!!uid && !loaded)}
            onContinue={(details) => void submit(details)}
            extra={
              !editor?.id && (
                <label className="check">
                  <input type="checkbox" checked={save} disabled={locked} onChange={(event) => setSave(event.target.checked)} />
                  <span className="check__box" aria-hidden="true" />
                  Save this address to my account for next time
                </label>
              )
            }
          />
        </div>
      )}
      {error && (
        <div role="alert" className="book__error">
          <p className="cfield__error">{error}</p>
          <button type="button" className="link" disabled={locked} onClick={() => { setLoaded(false); setRetry((value) => value + 1); }}>
            Retry loading addresses
          </button>
        </div>
      )}
    </div>
  );
}
