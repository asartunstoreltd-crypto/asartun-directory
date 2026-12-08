import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';

export function MyServiceRequests({ onBack }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openingPath, setOpeningPath] = useState(null);
  const [requestError, setRequestError] = useState('');

  useEffect(() => {
    loadMyRequests();
  }, []);

  async function loadMyRequests() {
    try {
      setLoading(true);
      setRequestError('');

      const { data, error } = await supabase.rpc(
        'get_my_manual_service_requests'
      );

      if (error) {
        throw error;
      }

      setRequests(
        Array.isArray(data) ? data : []
      );
    } catch (error) {
      console.error(
        'Load my service requests error:',
        error
      );

      setRequestError(
        error?.message ||
          'Unable to load your service requests.'
      );
    } finally {
      setLoading(false);
    }
  }

  function getStatusLabel(status) {
    const value = String(
      status || ''
    ).toLowerCase();

    if (value === 'pending') {
      return 'Pending';
    }

    if (value === 'processing') {
      return 'Processing';
    }

    if (
      value === 'success' ||
      value === 'completed'
    ) {
      return 'Completed';
    }

    if (
      value === 'cancelled' ||
      value === 'canceled'
    ) {
      return 'Cancelled';
    }

    if (value === 'failed') {
      return 'Failed';
    }

    if (value === 'refunded') {
      return 'Refunded';
    }

    return status || 'Pending';
  }

  function getStatusClass(status) {
    const value = String(
      status || ''
    ).toLowerCase();

    if (
      value === 'success' ||
      value === 'completed'
    ) {
      return 'status-success';
    }

    if (value === 'processing') {
      return 'status-processing';
    }

    if (value === 'pending') {
      return 'status-pending';
    }

    if (
      value === 'failed' ||
      value === 'cancelled' ||
      value === 'canceled'
    ) {
      return 'status-failed';
    }

    return '';
  }

  function money(value) {
    return `₦${Number(
      value || 0
    ).toLocaleString('en-NG', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;
  }

  function dateTime(value) {
    if (!value) {
      return '-';
    }

    return new Date(value).toLocaleString(
      'en-NG',
      {
        dateStyle: 'medium',
        timeStyle: 'short'
      }
    );
  }

  function getDetails(item) {
    const payload =
      item?.request_payload || {};

    if (
      payload.details &&
      typeof payload.details === 'object'
    ) {
      return payload.details;
    }

    const {
      service_type,
      ...details
    } = payload;

    return details;
  }

  function getDocuments(item) {
    const response =
      item?.response_payload || {};

    const approved =
      Array.isArray(
        response.approved_documents
      )
        ? response.approved_documents
        : [];

    const results =
      Array.isArray(
        response.result_documents
      )
        ? response.result_documents
        : [];

    const documents =
      Array.isArray(response.documents)
        ? response.documents
        : [];

    return [
      ...approved,
      ...results,
      ...documents
    ];
  }

  async function openDocument(document) {
    try {
      if (!document?.path) {
        throw new Error(
          'Document path is unavailable.'
        );
      }

      setOpeningPath(document.path);
      setRequestError('');

      const { data, error } =
        await supabase.storage
          .from('service-documents')
          .createSignedUrl(
            document.path,
            300
          );

      if (error) {
        throw error;
      }

      if (!data?.signedUrl) {
        throw new Error(
          'Unable to open document.'
        );
      }

      window.open(
        data.signedUrl,
        '_blank',
        'noopener,noreferrer'
      );
    } catch (error) {
      console.error(
        'Open service document error:',
        error
      );

      setRequestError(
        error?.message ||
          'Unable to open document.'
      );
    } finally {
      setOpeningPath(null);
    }
  }

  return (
    <div>
      <div
        className="section-title"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '12px',
          flexWrap: 'wrap'
        }}
      >
        <div>
          <h2>My Requests</h2>

          <p>
            Track your ASARTUN service
            requests and completed documents.
          </p>
        </div>

        <button
          type="button"
          className="smallbtn"
          onClick={loadMyRequests}
          disabled={loading}
        >
          {loading
            ? 'Refreshing...'
            : 'Refresh'}
        </button>
      </div>

      {requestError && (
        <div className="notice">
          {requestError}
        </div>
      )}

      {loading ? (
        <div className="form-card">
          <p>
            Loading your requests...
          </p>
        </div>
      ) : requests.length === 0 ? (
        <div className="form-card">
          <h3>No Requests Yet</h3>

          <p>
            Your submitted ASARTUN
            service requests will appear
            here.
          </p>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gap: '16px'
          }}
        >
          {requests.map(item => {
            const details =
              getDetails(item);

            const documents =
              getDocuments(item);
              const response =
  item?.response_payload || {};

const resultText =
  response?.result_text || '';

const cancellation =
  response?.cancellation || null;

const isRefunded =
  String(item.status || '').toLowerCase() ===
  'refunded';

const isFailed =
  String(item.status || '').toLowerCase() ===
  'failed';

  

            const entries =
              Object.entries(
                details || {}
              ).filter(
                ([, value]) =>
                  value !== null &&
                  value !== undefined &&
                  value !== ''
              );


            return (
              <div
                key={item.id}
                className="form-card"
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent:
                      'space-between',
                    gap: '12px',
                    alignItems:
                      'flex-start',
                    flexWrap: 'wrap'
                  }}
                >
                  <div>
                    <h3
                      style={{
                        marginTop: 0,
                        marginBottom:
                          '4px'
                      }}
                    >
                      {item.product_name ||
                        item.service_name ||
                        'ASARTUN Service'}
                    </h3>

                    {item.service_name &&
                      item.service_name !==
                        item.product_name && (
                        <small>
                          {
                            item.service_name
                          }
                        </small>
                      )}
                  </div>

                  <span
                    className={`transaction-status ${getStatusClass(
                      item.status
                    )}`}
                  >
                    {getStatusLabel(
                      item.status
                    )}
                  </span>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns:
                      'repeat(auto-fit, minmax(160px, 1fr))',
                    gap: '12px',
                    marginTop: '16px'
                  }}
                >
                  <div>
                    <small>Amount</small>

                    <div>
                      <strong>
                        {money(
                          item.amount
                        )}
                      </strong>
                    </div>
                  </div>

                  <div>
                    <small>
                      Reference
                    </small>

                    <div
                      style={{
                        wordBreak:
                          'break-all'
                      }}
                    >
                      <strong>
                        {item.reference}
                      </strong>
                    </div>
                  </div>

                  <div>
                    <small>
                      Submitted
                    </small>

                    <div>
                      {dateTime(
                        item.created_at
                      )}
                    </div>
                  </div>

                  {item.processing_started_at && (
                    <div>
                      <small>
                        Processing Started
                      </small>

                      <div>
                        {dateTime(
                          item.processing_started_at
                        )}
                      </div>
                    </div>
                  )}

                  {item.completed_at && (
                    <div>
                      <small>
                        Completed
                      </small>

                      <div>
                        {dateTime(
                          item.completed_at
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {entries.length > 0 && (
                  <div
                    style={{
                      marginTop: '18px'
                    }}
                  >
                    <h4>
                      Request Details
                    </h4>

                    <div
                      style={{
                        display: 'grid',
                        gap: '8px'
                      }}
                    >
                      {entries.map(
                        ([key, value]) => (
                          <div
                            key={key}
                          >
                            <strong>
                              {String(key)
                                .replace(
                                  /_/g,
                                  ' '
                                )
                                .replace(
                                  /\b\w/g,
                                  letter =>
                                    letter.toUpperCase()
                                )}
                              :
                            </strong>{' '}
                            {typeof value ===
                            'object'
                              ? JSON.stringify(
                                  value
                                )
                              : String(
                                  value
                                )}
                          </div>
                        )
                      )}
                    </div>
                  </div>
                )}

                {item.customer_note && (
                  <div
                    style={{
                      marginTop: '16px'
                    }}
                  >
                    <strong>
                      Your Note
                    </strong>

                    <p>
                      {
                        item.customer_note
                      }
                    </p>
                  </div>
                )}

               {item.staff_note && !isRefunded && !isFailed && (
  <div
    style={{
      marginTop: '16px',
      padding: '12px 14px',
      background: '#f6f7f8',
      border: '1px solid #e1e4e8',
      borderRadius: '10px',
      color: '#374151'
    }}
  >
    <div
      style={{
        fontSize: '12px',
        fontWeight: 700,
        color: '#6b7280',
        marginBottom: '5px'
      }}
    >
      ASARTUN UPDATE
    </div>

    <div
      style={{
        fontSize: '14px',
        lineHeight: 1.5
      }}
    >
      {item.staff_note}
    </div>
  </div>
)}
                {resultText && !isRefunded && !isFailed && (
  <div
    className="notice"
    style={{
      marginTop: '16px'
    }}
  >
    <strong>Service Result</strong>

    <div
      style={{
        marginTop: '6px',
        fontSize: '16px',
        fontWeight: 600,
        wordBreak: 'break-word'
      }}
    >
      {resultText}
    </div>
  </div>
)}

                {documents.length >
                  0 && (
                  <div
                    style={{
                      marginTop: '18px'
                    }}
                  >
                    <h4>
                      Documents
                    </h4>

                    <div
                      style={{
                        display: 'flex',
                        flexDirection:
                          'column',
                        gap: '8px'
                      }}
                    >
                      {documents.map(
                        (
                          document,
                          index
                        ) => (
                          <button
                            key={`${
                              document.path ||
                              index
                            }-${index}`}
                            type="button"
                            className="smallbtn"
                            disabled={
                              openingPath ===
                              document.path
                            }
                            onClick={() =>
                              openDocument(
                                document
                              )
                            }
                          >
                            {openingPath ===
                            document.path
                              ? 'Opening...'
                              : `📄 ${
                                  document.name ||
                                  `Document ${
                                    index +
                                    1
                                  }`
                                }`}
                          </button>
                        )
                      )}
                    </div>
                  </div>
               )}
{cancellation && (
  <div
    style={{
      marginTop: '16px',
      padding: '14px 16px',
      background: isRefunded
        ? '#ecfdf3'
        : '#fff7ed',
      border: isRefunded
        ? '1px solid #bbf7d0'
        : '1px solid #fed7aa',
      borderLeft: isRefunded
        ? '4px solid #16a34a'
        : '4px solid #ea580c',
      borderRadius: '10px',
      color: '#1f2937'
    }}
  >
    <strong
      style={{
        display: 'block',
        color: isRefunded
          ? '#166534'
          : '#9a3412',
        marginBottom: '7px'
      }}
    >
      {isRefunded
        ? '✓ Request Refunded'
        : 'Request Could Not Be Completed'}
    </strong>

    {cancellation.reason && (
      <div
        style={{
          marginTop: '5px',
          fontSize: '14px'
        }}
      >
        <strong>Reason:</strong>{' '}
        {cancellation.reason}
      </div>
    )}

    {cancellation.refunded && (
      <div
        style={{
          marginTop: '5px',
          fontSize: '14px'
        }}
      >
        <strong>Refund:</strong>{' '}
        {money(cancellation.refund_amount)} returned to your wallet.
      </div>
    )}

    {cancellation.cancelled_at && (
      <div
        style={{
          marginTop: '8px',
          fontSize: '12px',
          color: '#6b7280'
        }}
      >
        {dateTime(cancellation.cancelled_at)}
      </div>
    )}
  </div>
)}

{String(
  item.status || ''
).toLowerCase() ===
  'pending' && (
                  <p
                    style={{
                      marginTop: '16px',
                      opacity: 0.7
                    }}
                  >
                    Your request has been
                    received and is waiting
                    for processing.
                  </p>
                )}

                {String(
                  item.status || ''
                ).toLowerCase() ===
                  'processing' && (
                  <p
                    style={{
                      marginTop: '16px',
                      opacity: 0.7
                    }}
                  >
                    ASARTUN is currently
                    processing your request.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
      

      {onBack && (
        <button
          type="button"
          className="smallbtn"
          onClick={onBack}
          style={{
            marginTop: '20px'
          }}
        >
          ← Back to Dashboard
        </button>
      )}
    </div>
  );
}
