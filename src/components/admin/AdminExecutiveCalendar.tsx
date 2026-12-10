import React, { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  Clock,
  Edit3,
  ExternalLink,
  LogOut,
  MapPin,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {
  connectGoogleCalendar,
  disconnectGoogleCalendar,
  getCalendarAccessToken,
  getCalendarConnectedEmail,
} from '../../lib/firebase';
import type { EnquiryItem, GoogleCalendarEvent } from '../../types/cms';
import { sanitizeUrl } from '../../utils/ecosystem';

interface AdminExecutiveCalendarProps {
  prefillEnquiry?: EnquiryItem | null;
  onClearPrefill?: () => void;
}

type PendingMutation =
  | {
      kind: 'create';
      payload: {
        summary: string;
        description: string;
        location: string;
        startIso: string;
        endIso: string;
        attendeeEmail?: string;
      };
    }
  | {
      kind: 'update';
      eventId: string;
      payload: {
        summary: string;
        description: string;
        location: string;
        startIso: string;
        endIso: string;
      };
    }
  | {
      kind: 'delete';
      eventId: string;
      eventSummary: string;
    };

const CALENDAR_API_BASE = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';

function toLocalInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export const AdminExecutiveCalendar: React.FC<AdminExecutiveCalendarProps> = ({
  prefillEnquiry,
  onClearPrefill,
}) => {
  const [token, setToken] = useState<string | null>(() => getCalendarAccessToken());
  const [connectedEmail, setConnectedEmail] = useState<string | null>(() => getCalendarConnectedEmail());
  const [events, setEvents] = useState<GoogleCalendarEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Composer form
  const nowPlus1h = new Date(Date.now() + 60 * 60 * 1000);
  const nowPlus2h = new Date(Date.now() + 2 * 60 * 60 * 1000);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [summary, setSummary] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [startLocal, setStartLocal] = useState(toLocalInputValue(nowPlus1h));
  const [endLocal, setEndLocal] = useState(toLocalInputValue(nowPlus2h));
  const [attendeeEmail, setAttendeeEmail] = useState('');

  // Mandatory confirmation dialog state before any write/update/delete call
  const [pendingMutation, setPendingMutation] = useState<PendingMutation | null>(null);
  const [executingMutation, setExecutingMutation] = useState(false);

  useEffect(() => {
    if (prefillEnquiry) {
      setEditingId(null);
      setSummary(`Follow-up: ${prefillEnquiry.subject}`);
      setDescription(
        `Executive follow-up with ${prefillEnquiry.name} (${prefillEnquiry.email})${prefillEnquiry.organization ? ` from ${prefillEnquiry.organization}` : ''}.\n\nOriginal enquiry:\n${prefillEnquiry.message}`
      );
      setAttendeeEmail(prefillEnquiry.email);
      setLocation('Video / Executive Briefing');
    }
  }, [prefillEnquiry]);

  const fetchEvents = useCallback(async (activeToken: string) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const timeMin = new Date().toISOString();
      const params = new URLSearchParams({
        timeMin,
        singleEvents: 'true',
        orderBy: 'startTime',
        maxResults: '20',
      });
      const res = await fetch(`${CALENDAR_API_BASE}?${params.toString()}`, {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (res.status === 401) {
        setToken(null);
        setErrorMsg('Google Calendar session expired. Please reconnect to refresh your access token.');
        return;
      }
      if (!res.ok) {
        const errBody = await res.text();
        throw new Error(`Calendar API error (${res.status}): ${errBody.slice(0, 160)}`);
      }
      const data = await res.json();
      setEvents(Array.isArray(data.items) ? data.items : []);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load calendar events.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (token) {
      void fetchEvents(token);
    }
  }, [token, fetchEvents]);

  const handleConnect = async () => {
    setErrorMsg(null);
    setNotice(null);
    try {
      const res = await connectGoogleCalendar();
      setToken(res.accessToken);
      setConnectedEmail(res.email);
      setNotice('Connected to private Google Calendar.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Google Calendar authorization failed.');
    }
  };

  const handleDisconnect = async () => {
    await disconnectGoogleCalendar();
    setToken(null);
    setConnectedEmail(null);
    setEvents([]);
    setNotice('Disconnected Google Calendar session.');
  };

  const requestSaveConfirmation = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!summary.trim()) {
      setErrorMsg('Please enter an event title.');
      return;
    }
    const startDate = new Date(startLocal);
    const endDate = new Date(endLocal);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate <= startDate) {
      setErrorMsg('End time must be after start time.');
      return;
    }

    if (editingId) {
      setPendingMutation({
        kind: 'update',
        eventId: editingId,
        payload: {
          summary: summary.trim(),
          description: description.trim(),
          location: location.trim(),
          startIso: startDate.toISOString(),
          endIso: endDate.toISOString(),
        },
      });
    } else {
      setPendingMutation({
        kind: 'create',
        payload: {
          summary: summary.trim(),
          description: description.trim(),
          location: location.trim(),
          startIso: startDate.toISOString(),
          endIso: endDate.toISOString(),
          attendeeEmail: attendeeEmail.trim() || undefined,
        },
      });
    }
  };

  const executeConfirmedMutation = async () => {
    if (!pendingMutation || !token) return;
    setExecutingMutation(true);
    setErrorMsg(null);
    setNotice(null);

    try {
      if (pendingMutation.kind === 'create') {
        const body: Record<string, unknown> = {
          summary: pendingMutation.payload.summary,
          description: pendingMutation.payload.description,
          location: pendingMutation.payload.location,
          start: { dateTime: pendingMutation.payload.startIso },
          end: { dateTime: pendingMutation.payload.endIso },
        };
        if (pendingMutation.payload.attendeeEmail) {
          body.attendees = [{ email: pendingMutation.payload.attendeeEmail }];
        }
        const res = await fetch(CALENDAR_API_BASE, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body),
        });
        if (!res.ok) throw new Error(`Failed to create event (${res.status})`);
        setNotice(`Created calendar event "${pendingMutation.payload.summary}".`);
        setSummary('');
        setDescription('');
        setLocation('');
        setAttendeeEmail('');
        onClearPrefill?.();
      } else if (pendingMutation.kind === 'update') {
        const res = await fetch(`${CALENDAR_API_BASE}/${encodeURIComponent(pendingMutation.eventId)}`, {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            summary: pendingMutation.payload.summary,
            description: pendingMutation.payload.description,
            location: pendingMutation.payload.location,
            start: { dateTime: pendingMutation.payload.startIso },
            end: { dateTime: pendingMutation.payload.endIso },
          }),
        });
        if (!res.ok) throw new Error(`Failed to update event (${res.status})`);
        setNotice(`Updated calendar event "${pendingMutation.payload.summary}".`);
        setEditingId(null);
        setSummary('');
        setDescription('');
        setLocation('');
      } else if (pendingMutation.kind === 'delete') {
        const res = await fetch(`${CALENDAR_API_BASE}/${encodeURIComponent(pendingMutation.eventId)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error(`Failed to delete event (${res.status})`);
        setNotice(`Deleted calendar event "${pendingMutation.eventSummary}".`);
      }

      setPendingMutation(null);
      await fetchEvents(token);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Calendar action failed.');
      setPendingMutation(null);
    } finally {
      setExecutingMutation(false);
    }
  };

  const beginEdit = (ev: GoogleCalendarEvent) => {
    setEditingId(ev.id);
    setSummary(ev.summary || '');
    setDescription(ev.description || '');
    setLocation(ev.location || '');
    if (ev.start.dateTime) setStartLocal(toLocalInputValue(new Date(ev.start.dateTime)));
    if (ev.end.dateTime) setEndLocal(toLocalInputValue(new Date(ev.end.dateTime)));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#C8A97E] mb-1">
            Module O · Private Executive Schedule
          </p>
          <h1 className="font-display text-3xl font-light text-[#F4F5F7]">
            Executive Google Calendar
          </h1>
          <p className="text-xs text-[#98A0AE] mt-1">
            Strictly private to Admin CMS. Tokens remain in memory only; every create, update, or delete requires explicit confirmation.
          </p>
        </div>

        {token && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void fetchEvents(token)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/12 text-xs text-[#D4D8E0] hover:border-[#C8A97E]"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
            <button
              type="button"
              onClick={() => void handleDisconnect()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/12 text-xs text-[#98A0AE] hover:text-red-300"
            >
              <LogOut className="w-3.5 h-3.5" /> Disconnect
            </button>
          </div>
        )}
      </div>

      {errorMsg && (
        <div role="alert" className="p-3.5 rounded-lg border border-red-500/30 bg-red-500/10 text-xs text-red-200">
          {errorMsg}
        </div>
      )}
      {notice && (
        <div className="p-3.5 rounded-lg border border-[#C8A97E]/30 bg-[#C8A97E]/10 text-xs text-[#E5CFA8]">
          {notice}
        </div>
      )}

      {!token ? (
        <div className="rounded-xl border border-white/10 bg-[#0D0F14] p-10 text-center space-y-5">
          <Calendar className="w-10 h-10 text-[#C8A97E] mx-auto" />
          <div className="space-y-2 max-w-md mx-auto">
            <h2 className="font-display text-2xl font-light text-[#F4F5F7]">
              Connect Private Google Calendar
            </h2>
            <p className="text-xs text-[#98A0AE] leading-relaxed">
              Authorize access to manage executive briefings, enquiry follow-ups, and venture milestones directly inside the Admin CMS. Never exposed publicly.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleConnect()}
            className="gsi-material-button mx-auto"
          >
            <span className="gsi-material-button-content-wrapper">
              <span className="gsi-material-button-icon">
                <svg viewBox="0 0 48 48" className="w-5 h-5">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                </svg>
              </span>
              <span className="gsi-material-button-contents">Sign in with Google Calendar</span>
            </span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Event Composer */}
          <form
            onSubmit={requestSaveConfirmation}
            className="lg:col-span-5 rounded-xl border border-white/10 bg-[#0D0F14] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs uppercase tracking-[0.14em] text-[#C8A97E]">
                {editingId ? 'Edit Calendar Event' : 'Schedule New Executive Event'}
              </p>
              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setSummary('');
                    setDescription('');
                    setLocation('');
                  }}
                  className="text-xs text-[#98A0AE] hover:text-white"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            {connectedEmail && (
              <p className="text-[11px] font-mono text-[#7A8291]">Calendar: {connectedEmail}</p>
            )}

            <div>
              <label className="block text-[11px] text-[#98A0AE] mb-1">Event Title *</label>
              <input
                type="text"
                required
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Board Briefing / Brand Review"
                className="w-full px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-[#98A0AE] mb-1">Start *</label>
                <input
                  type="datetime-local"
                  required
                  value={startLocal}
                  onChange={(e) => setStartLocal(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#98A0AE] mb-1">End *</label>
                <input
                  type="datetime-local"
                  required
                  value={endLocal}
                  onChange={(e) => setEndLocal(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-[#98A0AE] mb-1">Location / Conference Link</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Executive Suite / Video Link"
                className="w-full px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
              />
            </div>

            {!editingId && (
              <div>
                <label className="block text-[11px] text-[#98A0AE] mb-1">Guest Email (Optional)</label>
                <input
                  type="email"
                  value={attendeeEmail}
                  onChange={(e) => setAttendeeEmail(e.target.value)}
                  placeholder="partner@organization.com"
                  className="w-full px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
                />
              </div>
            )}

            <div>
              <label className="block text-[11px] text-[#98A0AE] mb-1">Agenda / Notes</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#07080A] border border-white/12 text-xs text-[#F4F5F7]"
              />
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#C8A97E] text-[#07080A] text-xs font-medium hover:bg-[#D7BA92]"
            >
              <Plus className="w-4 h-4" />
              {editingId ? 'Review & Confirm Update' : 'Review & Confirm Event'}
            </button>
          </form>

          {/* Upcoming Events Feed */}
          <div className="lg:col-span-7 rounded-xl border border-white/10 bg-[#0D0F14] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/8 flex items-center justify-between">
              <span className="text-xs uppercase tracking-[0.14em] text-[#98A0AE]">
                Upcoming Executive Schedule ({events.length})
              </span>
              {loading && <span className="text-[11px] text-[#C8A97E]">Syncing...</span>}
            </div>
            <div className="divide-y divide-white/8">
              {events.length === 0 ? (
                <p className="p-10 text-center text-xs text-[#7A8291]">
                  No upcoming events found on your primary calendar.
                </p>
              ) : (
                events.map((ev) => {
                  const startText = ev.start.dateTime
                    ? new Date(ev.start.dateTime).toLocaleString()
                    : ev.start.date || 'Scheduled';
                  const safeLink = sanitizeUrl(ev.htmlLink);
                  return (
                    <div key={ev.id} className="p-4 flex items-start justify-between gap-4">
                      <div className="space-y-1 min-w-0">
                        <p className="text-sm font-medium text-[#F4F5F7]">{ev.summary || '(Untitled Event)'}</p>
                        <p className="text-xs text-[#C8A97E] flex items-center gap-1.5 font-mono">
                          <Clock className="w-3.5 h-3.5 shrink-0" /> {startText}
                        </p>
                        {ev.location && (
                          <p className="text-xs text-[#98A0AE] flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 shrink-0" /> {ev.location}
                          </p>
                        )}
                        {ev.description && (
                          <p className="text-xs text-[#7A8291] line-clamp-2">{ev.description}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {safeLink && (
                          <a
                            href={safeLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 text-[#98A0AE] hover:text-white"
                            title="Open in Google Calendar"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => beginEdit(ev)}
                          className="p-1.5 text-[#98A0AE] hover:text-[#C8A97E]"
                          title="Edit event"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPendingMutation({
                              kind: 'delete',
                              eventId: ev.id,
                              eventSummary: ev.summary || 'Untitled Event',
                            })
                          }
                          className="p-1.5 text-[#98A0AE] hover:text-red-400"
                          title="Delete event"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mandatory Explicit Confirmation Modal for ALL Calendar Mutations */}
      {pendingMutation && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Google Calendar Change"
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full rounded-xl border border-white/15 bg-[#0D0F14] p-6 space-y-5">
            <div className="flex items-center gap-2.5 text-[#C8A97E]">
              <ShieldAlert className="w-5 h-5" />
              <h3 className="font-display text-xl text-[#F4F5F7]">
                Confirm Google Calendar Action
              </h3>
            </div>

            {pendingMutation.kind === 'delete' ? (
              <p className="text-sm text-[#D4D8E0]">
                You are about to permanently delete{' '}
                <span className="text-white font-medium">"{pendingMutation.eventSummary}"</span>{' '}
                from your Google Calendar ({connectedEmail || 'primary'}).
              </p>
            ) : (
              <div className="space-y-2 text-xs text-[#D4D8E0]">
                <p>
                  You are about to{' '}
                  <strong className="text-white">
                    {pendingMutation.kind === 'create' ? 'create a new event' : 'modify an existing event'}
                  </strong>{' '}
                  on your Google Calendar ({connectedEmail || 'primary'}):
                </p>
                <div className="p-3.5 rounded-lg bg-[#07080A] border border-white/10 space-y-1 font-mono">
                  <p className="text-[#F4F5F7]">Title: {pendingMutation.payload.summary}</p>
                  <p className="text-[#98A0AE]">
                    Start: {new Date(pendingMutation.payload.startIso).toLocaleString()}
                  </p>
                  <p className="text-[#98A0AE]">
                    End: {new Date(pendingMutation.payload.endIso).toLocaleString()}
                  </p>
                  {pendingMutation.kind === 'create' && pendingMutation.payload.attendeeEmail && (
                    <p className="text-[#C8A97E]">
                      Guest: {pendingMutation.payload.attendeeEmail}
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={executingMutation}
                onClick={() => setPendingMutation(null)}
                className="px-4 py-2 rounded-lg border border-white/15 text-xs text-[#F4F5F7]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={executingMutation}
                onClick={() => void executeConfirmedMutation()}
                className={`px-4 py-2 rounded-lg text-xs font-medium ${
                  pendingMutation.kind === 'delete'
                    ? 'bg-red-600 text-white hover:bg-red-500'
                    : 'bg-[#C8A97E] text-[#07080A] hover:bg-[#D7BA92]'
                }`}
              >
                {executingMutation
                  ? 'Executing...'
                  : pendingMutation.kind === 'delete'
                    ? 'Confirm Delete'
                    : 'Confirm & Write to Calendar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
