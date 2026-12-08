// Receipt image for a successful purchase / any transaction.
// The drawing code below was moved UNCHANGED from the Transactions screen
// (function downloadTransactionReceipt), so receipts look exactly the same.
// What is new: the image can be prepared in the background (useReceipt) and shared
// (WhatsApp etc.) through the phone's share sheet, with a plain download as fallback.
import { useCallback, useEffect, useState } from 'react';

function formatMoney(amount) {
  return (
    '₦' +
    Number(amount || 0).toLocaleString(
      'en-NG',
      {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }
    )
  );
}

function formatDate(date) {
  if (!date) return '-';

  return new Date(date).toLocaleString(
    'en-NG',
    {
      dateStyle: 'medium',
      timeStyle: 'short'
    }
  );
}

function displayType(type) {
  if (!type) return 'TRANSACTION';

  return String(type)
    .replace(/_/g, ' ')
    .toUpperCase();
}

// transaction: { transaction_type, status, source, network, phone, amount, reference, created_at }
// source 'order' = data / airtime purchase (draws Service, Network, Beneficiary, Amount, Reference).
function drawReceiptCanvas(transaction) {
  const service = displayType(
    transaction.transaction_type
  );

  const rawStatus =
    String(transaction.status || '')
      .toLowerCase();

  const status =
    rawStatus === 'success'
      ? 'SUCCESSFUL'
      : rawStatus === 'refunded'
        ? 'REFUNDED'
        : rawStatus.toUpperCase();

  const beneficiary =
    transaction.phone || '-';

  const network =
    transaction.network || '-';

  const amount =
    formatMoney(transaction.amount);

  const reference =
    transaction.reference || '-';

  const date =
    formatDate(transaction.created_at);

  const canvas =
    document.createElement('canvas');

  canvas.width = 1080;
  canvas.height = 1350;

  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('Unable to create receipt.');
  }

  // Background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(
    0,
    0,
    canvas.width,
    canvas.height
  );

  // Header
  ctx.fillStyle = '#09291d';
  ctx.fillRect(
    0,
    0,
    canvas.width,
    260
  );

  ctx.textAlign = 'center';

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 54px Arial';
  ctx.fillText(
    'ASARTUN STORE LIMITED',
    canvas.width / 2,
    105
  );

  ctx.font = '32px Arial';
  ctx.fillText(
    'TRANSACTION RECEIPT',
    canvas.width / 2,
    170
  );

  ctx.font = '24px Arial';
  ctx.fillText(
    'Digital Services Made Simple',
    canvas.width / 2,
    215
  );

  // Status
  ctx.fillStyle = '#09291d';
  ctx.font = 'bold 34px Arial';
  ctx.fillText(
    status,
    canvas.width / 2,
    335
  );

  // Details
  ctx.textAlign = 'left';

  const left = 110;
  const right = 970;

  let y = 430;

  function drawRow(label, value) {
    ctx.fillStyle = '#667068';
    ctx.font = '26px Arial';

    ctx.fillText(
      label,
      left,
      y
    );

    ctx.fillStyle = '#09291d';
    ctx.font = 'bold 30px Arial';
    ctx.textAlign = 'right';

    ctx.fillText(
      String(value),
      right,
      y
    );

    ctx.textAlign = 'left';

    ctx.strokeStyle = '#dfe5e1';
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.moveTo(left, y + 28);
    ctx.lineTo(right, y + 28);
    ctx.stroke();

    y += 105;
  }

  drawRow(
    'Service',
    service
  );

  if (transaction.network) {
    drawRow(
      'Network',
      network
    );
  }

  if (
    (
      transaction.source === 'order' ||
      transaction.source === 'airtime_cash'
    ) &&
    transaction.phone
  ) {
    drawRow(
      'Beneficiary',
      beneficiary
    );
  }

  if (transaction.source === 'airtime_cash') {
    drawRow(
      'Airtime Amount',
      formatMoney(transaction.airtime_amount)
    );

    drawRow(
      'Customer Rate',
      `${Number(transaction.customer_rate || 0)}%`
    );
  }

  drawRow(
    'Amount',
    amount
  );

  drawRow(
    'Date',
    date
  );

  // Reference separately because it can be long
  ctx.fillStyle = '#667068';
  ctx.font = '26px Arial';
  ctx.fillText(
    'ASARTUN Reference',
    left,
    y
  );

  y += 48;

  ctx.fillStyle = '#09291d';
  ctx.font = 'bold 23px Arial';

  const maxWidth = 860;

  function wrapText(
    text,
    x,
    startY,
    lineHeight
  ) {
    const words =
      String(text).split('');

    let line = '';
    let lineY = startY;

    for (let i = 0; i < words.length; i++) {
      const testLine =
        line + words[i];

      const width =
        ctx.measureText(testLine).width;

      if (
        width > maxWidth &&
        line.length > 0
      ) {
        ctx.fillText(
          line,
          x,
          lineY
        );

        line =
          words[i];

        lineY += lineHeight;
      } else {
        line = testLine;
      }
    }

    if (line) {
      ctx.fillText(
        line,
        x,
        lineY
      );
    }

    return lineY;
  }

  y = wrapText(
    reference,
    left,
    y,
    36
  );

  // Refunded message
  if (
    transaction.source === 'order' &&
    status === 'REFUNDED'
  ) {
    y += 90;

    ctx.fillStyle = '#09291d';
    ctx.font = 'bold 27px Arial';

    ctx.fillText(
      'Transaction Refunded',
      left,
      y
    );
  }

  // Footer
  ctx.textAlign = 'center';

  ctx.fillStyle = '#09291d';
  ctx.font = 'bold 28px Arial';

  ctx.fillText(
    'Thank you for choosing ASARTUN.',
    canvas.width / 2,
    1190
  );

  ctx.fillStyle = '#667068';
  ctx.font = '23px Arial';

  ctx.fillText(
    'Keep this receipt for your records.',
    canvas.width / 2,
    1240
  );

  ctx.fillStyle = '#09291d';
  ctx.fillRect(
    0,
    1300,
    canvas.width,
    50
  );

  return canvas;
}

function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      blob => (blob ? resolve(blob) : reject(new Error('Unable to generate receipt.'))),
      'image/png'
    );
  });
}

export function receiptFileName(transaction) {
  const reference = String(transaction?.reference || 'receipt').replace(/[^A-Za-z0-9._-]/g, '_');
  return `ASARTUN-Receipt-${reference}.png`;
}

export async function createReceiptFile(transaction) {
  const blob = await canvasToBlob(drawReceiptCanvas(transaction));
  return new File([blob], receiptFileName(transaction), { type: 'image/png' });
}

export function downloadReceiptFile(file) {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Share sheet first (works inside most phone browsers/WebViews), download otherwise.
// Returns 'shared' | 'cancelled' | 'downloaded'.
export async function shareReceiptFile(file) {
  if (typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'ASARTUN Receipt' });
      return 'shared';
    } catch (error) {
      if (error && error.name === 'AbortError') return 'cancelled';
      // any other share failure: fall back to a normal download below
    }
  }
  downloadReceiptFile(file);
  return 'downloaded';
}

// Builds the receipt image in the background as soon as `transaction` is set, so that
// Share can run immediately inside the tap (some browsers refuse to share after a delay).
export function useReceipt(transaction) {
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setFile(null);
    setError('');

    if (!transaction) return undefined;

    createReceiptFile(transaction)
      .then(created => { if (!cancelled) setFile(created); })
      .catch(failure => { if (!cancelled) setError(failure?.message || 'Unable to create receipt.'); });

    return () => { cancelled = true; };
  }, [transaction]);

  const share = useCallback(() => (file ? shareReceiptFile(file) : Promise.resolve('not-ready')), [file]);
  const download = useCallback(() => { if (file) downloadReceiptFile(file); }, [file]);

  return { ready: Boolean(file), error, share, download };
}

// For screens that already have a full transaction object (e.g. Transactions).
export async function downloadReceipt(transaction) {
  downloadReceiptFile(await createReceiptFile(transaction));
}
