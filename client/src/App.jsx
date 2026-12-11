import { useEffect, useState } from 'react';
import { createTicket, listTickets, setTicketStatus } from './api.js';

const STATUS_LABELS = { open: 'Open', in_progress: 'In progress', done: 'Done' };
const NEXT_STATUS = { open: 'in_progress', in_progress: 'done' };
const FILTERS = ['all', 'open', 'in_progress', 'done'];

export default function App() {
  const [filter, setFilter] = useState('all');
  const [tickets, setTickets] = useState([]);
  const [loadState, setLoadState] = useState('loading');
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [titleError, setTitleError] = useState('');
  const [addFailure, setAddFailure] = useState('');
  const [adding, setAdding] = useState(false);

  const [movingId, setMovingId] = useState(null);
  const [moveFailure, setMoveFailure] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let ignore = false;
    listTickets(filter).then(
      (data) => {
        if (ignore) return;
        setTickets(data);
        setLoadState('ready');
      },
      (err) => {
        if (ignore) return;
        setLoadError(err.message);
        setLoadState('failed');
      }
    );
    return () => {
      ignore = true;
    };
  }, [filter, reloadKey]);

  function reload() {
    setLoadState('loading');
    setReloadKey((key) => key + 1);
  }

  function changeFilter(value) {
    if (value === filter) return;
    setFilter(value);
    setLoadState('loading');
    setMoveFailure('');
    setNotice('');
  }

  async function handleAdd(event) {
    event.preventDefault();
    setAdding(true);
    setTitleError('');
    setAddFailure('');
    setNotice('');
    try {
      const ticket = await createTicket({ title, description });
      setTitle('');
      setDescription('');
      if (loadState !== 'ready') {
        reload();
      } else if (filter === 'all' || filter === ticket.status) {
        setTickets((current) => [ticket, ...current]);
      } else {
        setNotice(`Ticket added. It is hidden because the filter is set to ${STATUS_LABELS[filter]}.`);
      }
    } catch (err) {
      if (err.status === 400) {
        setTitleError(err.message);
      } else {
        setAddFailure(`Your ticket was not added. ${err.message}`);
      }
    } finally {
      setAdding(false);
    }
  }

  async function handleMove(ticket) {
    setMovingId(ticket._id);
    setMoveFailure('');
    setNotice('');
    try {
      const updated = await setTicketStatus(ticket._id, NEXT_STATUS[ticket.status]);
      setTickets((current) =>
        filter === 'all' || filter === updated.status
          ? current.map((t) => (t._id === updated._id ? updated : t))
          : current.filter((t) => t._id !== updated._id)
      );
    } catch (err) {
      setMoveFailure(`Could not move "${ticket.title}". ${err.message}`);
    } finally {
      setMovingId(null);
    }
  }

  return (
    <main className="page">
      <h1>Tickets</h1>

      <form className="card form" onSubmit={handleAdd} noValidate>
        <h2>New ticket</h2>

        <label htmlFor="title">Title</label>
        <input
          id="title"
          type="text"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          aria-invalid={titleError ? true : undefined}
          aria-describedby={titleError ? 'title-error' : undefined}
        />
        {titleError && (
          <p id="title-error" className="field-error" role="alert">
            {titleError}
          </p>
        )}

        <label htmlFor="description">
          Description <span className="muted">(optional)</span>
        </label>
        <textarea
          id="description"
          rows={3}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />

        {addFailure && (
          <p className="failure" role="alert">
            {addFailure}
          </p>
        )}

        <button type="submit" className="primary" disabled={adding}>
          {adding ? 'Adding…' : 'Add'}
        </button>
      </form>

      <section aria-label="Ticket list">
        <div className="filter" role="group" aria-label="Filter by status">
          {FILTERS.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => changeFilter(value)}
            >
              {value === 'all' ? 'All' : STATUS_LABELS[value]}
            </button>
          ))}
        </div>

        {notice && (
          <p className="notice" role="status">
            {notice}
          </p>
        )}
        {moveFailure && (
          <p className="failure" role="alert">
            {moveFailure}
          </p>
        )}

        {loadState === 'loading' && <p className="muted">Loading tickets…</p>}

        {loadState === 'failed' && (
          <div className="failure" role="alert">
            <p>Could not load tickets. {loadError}</p>
            <button type="button" onClick={reload}>
              Try again
            </button>
          </div>
        )}

        {loadState === 'ready' && tickets.length === 0 && (
          <p className="muted">
            {filter === 'all' ? 'No tickets yet. Add one above.' : `No ${STATUS_LABELS[filter]} tickets.`}
          </p>
        )}

        {loadState === 'ready' && tickets.length > 0 && (
          <ul className="tickets">
            {tickets.map((ticket) => (
              <li key={ticket._id} className="card ticket">
                <div className="ticket-text">
                  <p className="ticket-title">{ticket.title}</p>
                  {ticket.description && <p className="muted">{ticket.description}</p>}
                </div>
                <span className={`status status-${ticket.status}`}>{STATUS_LABELS[ticket.status]}</span>
                {NEXT_STATUS[ticket.status] && (
                  <button type="button" disabled={movingId === ticket._id} onClick={() => handleMove(ticket)}>
                    {movingId === ticket._id ? 'Moving…' : `Move to ${STATUS_LABELS[NEXT_STATUS[ticket.status]]}`}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
