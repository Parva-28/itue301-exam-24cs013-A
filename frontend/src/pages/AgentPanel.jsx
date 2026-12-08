import PageHero from '../components/PageHero.jsx';

export default function AgentPanel() {
  return (
    <>
      <PageHero
        kicker="Agent tools"
        meta="Agents only"
        title="Agent Panel"
        description="Tools for delivery agents to move parcels from booking to doorstep."
      />
      <section className="container section">
        <div className="banner">
          <div className="banner-tag mono">Status updates</div>
          <div className="banner-body">
            <p className="mono accent">Placeholder</p>
            <h2>Status updates will appear here.</h2>
            <p className="muted">booked → in-transit → out-for-delivery → delivered</p>
          </div>
        </div>
      </section>
    </>
  );
}
