import { UploadResponse } from '../../types/finance';

interface ConfirmationProps {
  data: UploadResponse;
  onConfirm: () => void;
  onCancel: () => void;
}

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(amount);

export function Confirmation({ data, onConfirm, onCancel }: ConfirmationProps) {
  return (
    <div
      style={{
        border: '1px solid #e5e7eb',
        borderRadius: '12px',
        padding: '2rem',
        maxWidth: '540px',
        margin: '2rem auto',
        backgroundColor: '#ffffff',
        boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
      }}
    >
      <h2 style={{ margin: '0 0 0.75rem', fontSize: '1.25rem' }}>📊 Parsed Financial Summary</h2>
      <p style={{ color: '#6b7280', margin: 0 }}>
        <strong>{data.period_label}</strong>
      </p>
      <p style={{ color: '#6b7280', margin: '0.35rem 0 0' }}>Latest month: {data.latest_month}</p>

      <table style={{ width: '100%', marginTop: '1.25rem', borderCollapse: 'collapse' }}>
        <tbody>
          <tr>
            <td style={{ padding: '0.5rem 0' }}>Year-to-date giving</td>
            <td style={{ textAlign: 'right', color: '#1e8a57', fontWeight: 'bold' }}>
              {formatCurrency(data.ytd_revenue)}
            </td>
          </tr>
          <tr>
            <td style={{ padding: '0.5rem 0' }}>Year-to-date spending</td>
            <td style={{ textAlign: 'right', color: '#178686', fontWeight: 'bold' }}>
              {formatCurrency(data.ytd_spending)}
            </td>
          </tr>
          <tr style={{ borderTop: '2px solid #e5e7eb' }}>
            <td style={{ padding: '0.75rem 0', fontWeight: 'bold' }}>Year-to-date net</td>
            <td
              style={{
                textAlign: 'right',
                fontWeight: 'bold',
                color: data.ytd_net >= 0 ? '#1e8a57' : '#dc2626',
              }}
            >
              {formatCurrency(data.ytd_net)}
            </td>
          </tr>
        </tbody>
      </table>

      <p style={{ marginTop: '1rem', color: '#6b7280', fontSize: '0.9rem' }}>
        ✅ Dashboard payload ready ({data.months.length} months, {Object.keys(data.spending_by_category).length} spending categories)
      </p>

      <div style={{ marginTop: '1.5rem', display: 'flex', gap: '1rem', justifyContent: 'center' }}>
        <button
          onClick={onConfirm}
          style={{
            padding: '0.75rem 1.5rem',
            backgroundColor: '#2bb673',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
            fontWeight: 'bold',
          }}
        >
          Confirm & View Dashboard
        </button>
        <button
          onClick={onCancel}
          style={{
            padding: '0.75rem 1.5rem',
            backgroundColor: '#f3f4f6',
            color: '#374151',
            border: '1px solid #d1d5db',
            borderRadius: '8px',
            cursor: 'pointer',
          }}
        >
          Upload Different Files
        </button>
      </div>
    </div>
  );
}
