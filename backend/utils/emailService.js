const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
});

exports.sendMatchConfirmation = async (lostUser, foundUser, lostItem, foundItem) => {
  try {
    if (lostUser?.email) {
      await transporter.sendMail({
        from: `"Campus Lost & Found" <${process.env.EMAIL_USER}>`,
        to: lostUser.email, subject: `Good News! Your lost item (${lostItem.itemName}) has been found!`,
        html: `<h2 style="color: #16A34A;">Match Confirmed!</h2><p>Hello <strong>${lostUser.name}</strong>,</p><p>Your item <strong>${lostItem.itemName}</strong> has been matched. Contact the finder: ${foundItem.reportedBy} (${foundItem.contactNo}).</p>`
      });
    }
    if (foundUser?.email) {
      await transporter.sendMail({
        from: `"Campus Lost & Found" <${process.env.EMAIL_USER}>`,
        to: foundUser.email, subject: `Match Confirmed: ${foundItem.itemName}`,
        html: `<h2 style="color: #2563EB;">Match Confirmed!</h2><p>Hello <strong>${foundUser.name}</strong>,</p><p>The owner of <strong>${foundItem.itemName}</strong> has been verified. Please coordinate with them (${lostItem.contactNo}).</p>`
      });
    }
  } catch (error) { console.error('Email error:', error.message); }
};

exports.sendClaimNotification = async (adminEmail, claimantName, itemName) => {
  try {
    if (!adminEmail) return;
    await transporter.sendMail({
      from: `"Campus Lost & Found" <${process.env.EMAIL_USER}>`,
      to: adminEmail, subject: `New Claim Submitted: ${itemName}`,
      html: `<p>Hello Admin,</p><p><strong>${claimantName}</strong> has submitted a claim for <strong>${itemName}</strong>. Please log in to review the proof.</p>`
    });
  } catch (err) { console.error('Email error:', err.message); }
};

exports.sendClaimStatusUpdate = async (userEmail, userName, itemName, status, remarks, custodyLocation) => {
  try {
    if (!userEmail) return;
    const isApproved = status === 'approved';
    const subject = isApproved ? `Claim Approved: ${itemName}` : `Claim Update: ${itemName}`;
    let body = `<p>Hello ${userName},</p>`;
    if (isApproved) {
      body += `<p>Your claim for <strong>${itemName}</strong> has been <strong>APPROVED</strong>.</p><p>Please pick it up at: <strong>${custodyLocation || 'Lost & Found Office'}</strong>.</p>`;
    } else {
      body += `<p>Your claim for <strong>${itemName}</strong> was rejected.</p>${remarks ? `<p>Remarks: <em>${remarks}</em></p>` : ''}`;
    }
    await transporter.sendMail({ from: `"Campus Lost & Found" <${process.env.EMAIL_USER}>`, to: userEmail, subject, html: body });
  } catch (err) { console.error('Email error:', err.message); }
};