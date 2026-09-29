import React from 'react';
import Header from '@/components/Header';
import { getCases } from '@/lib/data-service';
import { ClipboardList, AlertTriangle, Baby, Stethoscope, User, Calendar, MapPin } from 'lucide-react';
import Link from 'next/link';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function CasesPage() {
  const cases = await getCases();

  return (
    <>
      <Header
        title="Household Directory & Case History"
        subtitle="Manage family healthcare profiles, maternal tracking, vaccination schedules, and assigned workers"
      />

      <main className="main-content">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <div>
            <h2 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-heading)' }}>
              Registered Patient Cases ({cases.length})
            </h2>
            <p style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
              Real-time records synced from community household visits and family requests
            </p>
          </div>

          <Link href="/allocation" className="btn btn-primary">
            Smart Allocation Panel
          </Link>
        </div>

        <div className="table-container">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Patient Details</th>
                <th>Locality / Ward</th>
                <th>Requested Care</th>
                <th>Risk Profile</th>
                <th>Preferred Slot</th>
                <th>Assigned Worker</th>
                <th>Case Status</th>
              </tr>
            </thead>
            <tbody>
              {cases.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '48px 20px', color: 'var(--text-muted)' }}>
                    <ClipboardList size={32} color="#94A3B8" style={{ margin: '0 auto 10px auto', display: 'block' }} />
                    <div style={{ fontWeight: '700', color: 'var(--text-heading)', fontSize: '14px' }}>No Household Cases Registered Yet</div>
                    <div style={{ fontSize: '12px', marginTop: '4px' }}>
                      Patient households registered through the mobile app or web requests will appear here.
                    </div>
                  </td>
                </tr>
              ) : (
                cases.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div style={{ fontWeight: '800', color: 'var(--text-heading)' }}>{item.patientName}</div>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                      {item.age} yrs · {item.gender}
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <MapPin size={13} color="var(--primary)" />
                      <span style={{ fontWeight: '600' }}>{item.serviceArea}</span>
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>{item.village}</div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                      {item.requestedServices.map((srv) => (
                        <span
                          key={srv}
                          style={{
                            background: '#F1F5F9',
                            padding: '3px 8px',
                            borderRadius: '4px',
                            fontSize: '11.5px',
                            fontWeight: 600,
                          }}
                        >
                          {srv}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      {item.highRisk && (
                        <span className="badge badge-danger">
                          <AlertTriangle size={11} /> High Risk
                        </span>
                      )}
                      {item.pregnant && (
                        <span className="badge badge-info">
                          <Baby size={11} /> Maternal
                        </span>
                      )}
                      {!item.highRisk && !item.pregnant && (
                        <span className="badge badge-success">Routine Care</span>
                      )}
                    </div>
                  </td>
                  <td>
                    <div style={{ fontSize: '12.5px', fontWeight: '600' }}>{item.preferredDate}</div>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>{item.preferredTime}</div>
                  </td>
                  <td>
                    {item.assignedWorkerName ? (
                      <div>
                        <div style={{ fontWeight: '700', color: 'var(--primary)' }}>{item.assignedWorkerName}</div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Active Assignment</div>
                      </div>
                    ) : (
                      <span style={{ fontSize: '12px', color: '#D97706', fontWeight: 600 }}>Unassigned</span>
                    )}
                  </td>
                  <td>
                    {item.status === 'ASSIGNED' ? (
                      <span className="badge badge-success">Assigned</span>
                    ) : item.status === 'REQUESTED' ? (
                      <span className="badge badge-warning">Awaiting Match</span>
                    ) : (
                      <span className="badge badge-info">{item.status}</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
          </table>
        </div>
      </main>
    </>
  );
}
