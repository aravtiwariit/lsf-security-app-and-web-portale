const express = require('express');
const router = express.Router();
const PDFDocument = require('pdfkit');
const Client = require('../models/Client');
const { auth, adminOnly } = require('../middleware/auth');
const path = require('path');
const fs = require('fs');

function generateBillPDF(res, billData) {
  const doc = new PDFDocument({ size: 'A4', margin: 50 });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=bill_${billData.billNumber}.pdf`);
  doc.pipe(res);

  const primaryColor = '#c0392b';
  const darkColor = '#1a1a2e';
  const lightGray = '#f5f5f5';

  // Header background
  doc.rect(0, 0, 595, 140).fill('#1a1a2e');

  // Logo placeholder (replace with actual logo if available)
  // TODO: Replace logo path with actual logo file
  const logoPath = path.join(__dirname, '../../frontend/src/assets/images/logo.jpeg');
  if (fs.existsSync(logoPath)) {
    doc.image(logoPath, 50, 20, { width: 80, height: 80 });
  }

  // Company name
  doc.fillColor('#ffffff').fontSize(20).font('Helvetica-Bold')
    .text('LAKSHYA VIDHEE SECURITY FORCE', 145, 30, { width: 400 });

  doc.fontSize(9).font('Helvetica').fillColor('#cccccc')
    .text('Office Address: Parashuram Plaza, Shop No 101,', 145, 58)
    .text('Above Chandrabhaga Marriage Hall, Pisawali, Kalyan (E) 421306', 145, 70)
    .text('Phone: 9699520007  |  Website: laksyagroups.com', 145, 82);

  // Bill title
  doc.fillColor('#e74c3c').fontSize(14).font('Helvetica-Bold')
    .text('TAX INVOICE', 145, 100);

  // Bill details box
  doc.rect(0, 140, 595, 60).fill(lightGray);
  doc.fillColor(darkColor).fontSize(10).font('Helvetica-Bold')
    .text(`Bill No: ${billData.billNumber}`, 50, 155)
    .text(`Date: ${billData.date}`, 50, 170);
  doc.font('Helvetica')
    .text(`Service Period: ${billData.fromDate} to ${billData.toDate}`, 300, 155, { width: 250 });

  // Client details
  doc.rect(50, 220, 230, 100).stroke('#dddddd');
  doc.rect(315, 220, 230, 100).stroke('#dddddd');

  doc.fillColor(primaryColor).fontSize(10).font('Helvetica-Bold')
    .text('BILL TO:', 60, 230);
  doc.fillColor(darkColor).font('Helvetica').fontSize(9)
    .text(billData.clientName || '', 60, 245, { width: 210 })
    .text(billData.clientAddress || '', 60, 260, { width: 210 });
  if (billData.gstNumber) {
    doc.text(`GST: ${billData.gstNumber}`, 60, 290);
  }
  if (billData.mobileNumber) {
    doc.text(`Mobile: ${billData.mobileNumber}`, 60, 302);
  }

  doc.fillColor(primaryColor).fontSize(10).font('Helvetica-Bold')
    .text('FROM:', 325, 230);
  doc.fillColor(darkColor).font('Helvetica').fontSize(9)
    .text('Lakshya Vidhee Security Force', 325, 245)
    .text('Parashuram Plaza, Shop No 101,', 325, 258)
    .text('Kalyan (E) 421306', 325, 271)
    .text('GSTIN: [YOUR GST NUMBER]', 325, 284) // TODO: Add company GST
    .text('Phone: 9699520007', 325, 297);

  // Table header
  const tableTop = 340;
  doc.rect(50, tableTop, 495, 25).fill(darkColor);
  doc.fillColor('#ffffff').fontSize(9).font('Helvetica-Bold')
    .text('Service', 60, tableTop + 8)
    .text('Workers', 200, tableTop + 8)
    .text('Rate/Worker', 290, tableTop + 8)
    .text('Days', 390, tableTop + 8)
    .text('Amount', 450, tableTop + 8);

  // Table rows
  let y = tableTop + 25;
  let subtotal = 0;
  billData.services.forEach((service, i) => {
    const amount = service.workers * service.rate * (service.days || 1);
    subtotal += amount;
    if (i % 2 === 0) doc.rect(50, y, 495, 22).fill('#f9f9f9');
    doc.fillColor(darkColor).font('Helvetica').fontSize(9)
      .text(service.type, 60, y + 7)
      .text(service.workers.toString(), 200, y + 7)
      .text(`₹${service.rate.toLocaleString('en-IN')}`, 290, y + 7)
      .text((service.days || 1).toString(), 390, y + 7)
      .text(`₹${amount.toLocaleString('en-IN')}`, 450, y + 7);
    y += 22;
  });

  // Totals
  y += 10;
  doc.moveTo(50, y).lineTo(545, y).stroke('#dddddd');
  y += 10;

  const taxRate = billData.taxRate || 0;
  const taxAmount = (subtotal * taxRate) / 100;
  const total = subtotal + taxAmount;

  doc.fillColor(darkColor).font('Helvetica').fontSize(10)
    .text('Subtotal:', 380, y)
    .text(`₹${subtotal.toLocaleString('en-IN')}`, 450, y);
  y += 18;

  if (taxRate > 0) {
    doc.text(`${billData.taxType || 'GST'} (${taxRate}%):`, 380, y)
      .text(`₹${taxAmount.toLocaleString('en-IN')}`, 450, y);
    y += 18;
  }

  doc.rect(380, y, 165, 25).fill(darkColor);
  doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(11)
    .text('TOTAL:', 390, y + 7)
    .text(`₹${total.toLocaleString('en-IN')}`, 450, y + 7);
  y += 40;

  // Amount in words
  doc.fillColor(darkColor).font('Helvetica').fontSize(9)
    .text(`Amount in words: ${numberToWords(Math.round(total))} Rupees Only`, 50, y);
  y += 30;

  // Signature area
  // TODO: Replace signature/stamp with actual images when available
  // To add signature: doc.image('path/to/signature.png', 380, y, { width: 150 })
  // To add stamp: doc.image('path/to/stamp.png', 50, y, { width: 100 })
  doc.rect(50, y, 150, 60).stroke('#dddddd');
  doc.rect(380, y, 165, 60).stroke('#dddddd');

  doc.fillColor('#888888').fontSize(8)
    .text('[Company Stamp Here]', 65, y + 20) // TODO: Replace with actual stamp image
    .text('Stamp', 100, y + 45);

  doc.text('[Authorized Signature]', 395, y + 20) // TODO: Replace with actual signature image
    .text('For Lakshya Vidhee Security Force', 382, y + 45, { width: 160 });

  // Footer
  doc.rect(0, 770, 595, 70).fill('#1a1a2e');
  doc.fillColor('#aaaaaa').fontSize(8)
    .text('Thank you for your business! | laksyagroups.com | 9699520007', 50, 790, { align: 'center', width: 495 });

  doc.end();
}

function numberToWords(num) {
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  if (num === 0) return 'Zero';
  if (num < 20) return ones[num];
  if (num < 100) return tens[Math.floor(num / 10)] + (num % 10 ? ' ' + ones[num % 10] : '');
  if (num < 1000) return ones[Math.floor(num / 100)] + ' Hundred' + (num % 100 ? ' ' + numberToWords(num % 100) : '');
  if (num < 100000) return numberToWords(Math.floor(num / 1000)) + ' Thousand' + (num % 1000 ? ' ' + numberToWords(num % 1000) : '');
  if (num < 10000000) return numberToWords(Math.floor(num / 100000)) + ' Lakh' + (num % 100000 ? ' ' + numberToWords(num % 100000) : '');
  return numberToWords(Math.floor(num / 10000000)) + ' Crore' + (num % 10000000 ? ' ' + numberToWords(num % 10000000) : '');
}

// Generate bill for existing client
router.post('/generate', auth, adminOnly, async (req, res) => {
  try {
    const { clientId, fromDate, toDate, services, taxType, taxRate, billNumber } = req.body;
    let clientData = {};

    if (clientId) {
      const client = await Client.findById(clientId);
      if (client) {
        clientData = {
          clientName: client.buildingName,
          clientAddress: client.address,
          gstNumber: client.gstNumber,
          mobileNumber: client.mobileNumber,
        };
      }
    }

    generateBillPDF(res, {
      ...clientData,
      ...req.body,
      billNumber: billNumber || `LVSF-${Date.now()}`,
      date: new Date().toLocaleDateString('en-IN'),
      fromDate: new Date(fromDate).toLocaleDateString('en-IN'),
      toDate: new Date(toDate).toLocaleDateString('en-IN'),
      taxType, taxRate, services,
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Generate temporary bill
router.post('/temporary', auth, adminOnly, async (req, res) => {
  try {
    const { clientName, services, date, taxType, taxRate } = req.body;
    generateBillPDF(res, {
      clientName,
      billNumber: `TEMP-${Date.now()}`,
      date: new Date().toLocaleDateString('en-IN'),
      fromDate: new Date(date).toLocaleDateString('en-IN'),
      toDate: new Date(date).toLocaleDateString('en-IN'),
      services,
      taxType, taxRate,
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
