/**
 * Builds the full HTML document for the Labor Union Management System
 * Appointment & Terms Agreement, dynamically injecting the applicant's name
 * and the current generation date.
 */
export function buildAgreementHtml(
  applicantNameRaw: string | undefined,
  origin: string,
  employeeCodeRaw?: string,
  monthlySalaryRaw?: number | string,
  roleTypeRaw?: 'SUPER_AGENT' | 'AGENT' | 'WORKER'
): string {
  const applicantName = applicantNameRaw?.trim() || 'Applicant';
  const roleMap: Record<'SUPER_AGENT' | 'AGENT' | 'WORKER', { title: string; department: string }> = {
    SUPER_AGENT: { title: 'Super Agent', department: 'Area Administration & Operations' },
    AGENT: { title: 'Agent', department: 'Field Operations' },
    WORKER: { title: 'Worker', department: 'Workforce Operations' }
  };
  const roleInfo = roleMap[roleTypeRaw || 'WORKER'] || roleMap.WORKER;
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  const currentDateDDMMYYYY = `${dd}/${mm}/${yyyy}`;
  const currentDateISO = `${yyyy}-${mm}-${dd}`;
  const logoUrl = `${origin}/logo.png`;

  const parsedSalary = Number(monthlySalaryRaw);
  const monthlyGross = Number.isFinite(parsedSalary) && parsedSalary > 0 ? parsedSalary : 39600;
  const yearlyGross = monthlyGross * 12;

  const basicMonthly = Math.round(monthlyGross * 0.55);
  const hraMonthly = Math.round(monthlyGross * 0.20);
  const ltaMonthly = Math.round(monthlyGross * 0.15);
  const insuranceMonthly = Math.max(0, monthlyGross - basicMonthly - hraMonthly - ltaMonthly);

  const profTaxMonthly = monthlyGross >= 10000 ? 200 : 0;
  const otherDedMonthly = monthlyGross >= 5000 ? 200 : 0;
  const totalDedMonthly = profTaxMonthly + otherDedMonthly;
  const totalDedYearly = profTaxMonthly * 12 + insuranceMonthly * 12 + otherDedMonthly * 12;

  const netMonthly = monthlyGross - totalDedMonthly;
  const netYearly = yearlyGross - totalDedYearly;

  const fmt = (n: number) =>
    n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmtInt = (n: number) => n.toLocaleString('en-IN');

  const escapeHtml = (str: string) =>
    str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const safeName = escapeHtml(applicantName);
  const safeRefNo = escapeHtml(employeeCodeRaw?.trim() || '2627/1006/0050');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>Labor Union Management System - Agreement - ${safeName}</title>
<style>
  @page {
    size: A4;
    margin: 14mm 15mm 14mm 15mm;
  }

  * {
    box-sizing: border-box;
  }

  body {
    font-family: 'Segoe UI', 'Calibri', Arial, sans-serif;
    font-size: 10pt;
    line-height: 1.42;
    color: #111827;
    margin: 0;
    padding: 20px 28px;
    background: #ffffff;
    position: relative;
  }

  @media print {
    body {
      padding: 0;
    }
  }

  .watermark-bg {
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 340px;
    height: auto;
    opacity: 0.09;
    z-index: 0;
    pointer-events: none;
  }

  .doc-content {
    position: relative;
    z-index: 1;
  }

  .running-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-bottom: 2px solid #1e3a8a;
    padding-bottom: 8px;
    margin-bottom: 14px;
  }

  .running-header-left h1 {
    margin: 0;
    font-size: 13.5pt;
    font-weight: 800;
    color: #1e3a8a;
    letter-spacing: 0.02em;
  }

  .running-header-left p {
    margin: 2px 0 0 0;
    font-size: 8.2pt;
    color: #475569;
  }

  .running-header-logo {
    width: 44px;
    height: 44px;
    object-fit: contain;
    border-radius: 6px;
  }

  .meta-row {
    display: flex;
    justify-content: space-between;
    font-weight: 700;
    font-size: 10pt;
    margin-bottom: 12px;
  }

  .salutation {
    font-weight: 700;
    margin-bottom: 10px;
  }

  .congrats {
    color: #15803d;
    font-weight: 700;
    margin: 8px 0;
  }

  h2.section-heading {
    font-size: 10.5pt;
    font-weight: 700;
    text-decoration: underline;
    margin: 14px 0 6px 0;
    color: #0f172a;
  }

  h3.sub-heading {
    font-size: 10pt;
    font-weight: 700;
    margin: 12px 0 6px 0;
    color: #0f172a;
  }

  p {
    margin: 0 0 8px 0;
    text-align: justify;
  }

  .indent-block {
    margin-left: 22px;
  }

  .bold-label {
    font-weight: 700;
  }

  .terms-box {
    background: rgba(248, 250, 252, 0.85);
    border-left: 3px solid #1e3a8a;
    padding: 6px 10px;
    margin: 6px 0 6px 0;
    border-radius: 0 6px 6px 0;
    font-size: 9.4pt;
    line-height: 1.38;
  }

  .terms-list {
    margin: 4px 0 0 18px;
    padding: 0;
  }

  .terms-list li {
    margin-bottom: 3px;
    text-align: justify;
  }

  .page-break {
    page-break-before: always;
    break-before: page;
    margin-top: 28px;
    padding-top: 16px;
    border-top: 1px dashed #cbd5e1;
  }

  @media print {
    .page-break {
      margin-top: 0;
      padding-top: 0;
      border-top: none;
    }
  }

  table.annexure-table {
    width: 100%;
    border-collapse: collapse;
    margin: 6px 0 10px 0;
    font-size: 9pt;
  }

  table.annexure-table th,
  table.annexure-table td {
    border: 1px solid #1e293b;
    padding: 4px 8px;
  }

  table.annexure-table tr.banner-green th {
    background-color: #16a34a;
    color: #ffffff;
    text-align: center;
    font-weight: 700;
    font-size: 10pt;
  }

  table.annexure-table tr.col-header th {
    background-color: #facc15;
    color: #0f172a;
    font-weight: 700;
  }

  table.annexure-table tr.row-highlight td {
    background-color: #86efac;
    font-weight: 700;
  }

  table.annexure-table tr.row-total td {
    font-weight: 700;
    background-color: #f8fafc;
  }

  table.annexure-table td.num,
  table.annexure-table th.num {
    text-align: right;
  }

  .declaration-box {
    border: 1px solid #334155;
    padding: 6px 10px;
    margin: 8px 0 10px 0;
    background: rgba(248, 250, 252, 0.9);
    font-size: 9pt;
  }

  .sign-grid {
    display: flex;
    justify-content: space-between;
    margin-top: 14px;
    gap: 24px;
  }

  .sign-col {
    width: 46%;
    font-size: 9pt;
  }

  .sign-line {
    border-top: 1px solid #0f172a;
    margin-top: 26px;
    padding-top: 4px;
    font-weight: 700;
  }

  .office-grid {
    display: flex;
    justify-content: space-between;
    gap: 14px;
    margin-top: 12px;
    padding-top: 8px;
    border-top: 1px solid #cbd5e1;
    font-size: 7.8pt;
    color: #475569;
  }

  .office-col {
    width: 32%;
  }
</style>
</head>
<body>
  <img class="watermark-bg" src="${logoUrl}" alt="Labor Union Watermark" />
  <div class="doc-content">
    <!-- ==================== PAGE 1 ==================== -->
    <div class="running-header">
      <div class="running-header-left">
        <h1>LABOR UNION MANAGEMENT SYSTEM</h1>
        <p>Head Quarters: 2-27-163, Gandhi Nagar, Near Jammi Chettu, Wanaparthy, Telangana, India - 509103<br/>
        Email: talentacquisition@vrpigroup.co.in | Phone: (+91) 879-094-6714 | Website: my-dailywork.com</p>
      </div>
      <img class="running-header-logo" src="${logoUrl}" alt="Labor Union Logo" />
    </div>

    <div class="meta-row">
      <div>Ref. no.: ${safeRefNo}</div>
      <div>Date: ${currentDateDDMMYYYY}</div>
    </div>

    <div class="salutation">Mr./Ms. ${safeName}</div>

    <p>Dear <strong>${safeName}</strong>,</p>
    <div class="congrats">Congratulations!!</div>
    <p>With reference to your application and the subsequent interview(s) you have had with us, we are pleased to confirm your appointment for the above position in the Organization subject to the following terms and conditions:</p>

    <h2 class="section-heading">1. JOB TITLE:</h2>
    <p class="indent-block">You shall be designated as <strong>${roleInfo.title}</strong> in the <strong>${roleInfo.department}</strong>.</p>

    <h3 class="sub-heading">ANNUAL COMPENSATION</h3>
    <div class="indent-block">
      <p><strong>a.</strong> Your monthly gross compensation will be <strong>INR ${fmtInt(monthlyGross)}</strong> per month, with an annual compensation (CTC) of <strong>INR ${fmt(yearlyGross)}/-</strong> payable by the Organization as detailed in the Annexure.</p>
      <p><strong>b.</strong> Besides this, you will be eligible for Gratuity and leave encashment as per and subject to the conditions specified in the Payment of Gratuity Act, 1972 and other applicable acts.</p>
      <p><strong>c.</strong> Your compensation will be subject to income tax as per the provisions of the Income Tax Act, 1961, which may vary from time to time.</p>
    </div>

    <h2 class="section-heading">2. DATE OF JOINING:</h2>
    <div class="indent-block">
      <p>As agreed, you shall join the services of the organization on <strong>${currentDateISO}</strong>.</p>
      <p><strong>Reporting Venue / Address:</strong> 8th Floor (B-Block), Meenakshi Tech Park, Phase-2, Gachibowli, Hyderabad, Telangana 500032, India.</p>
    </div>

    <h3 class="sub-heading">GENERAL TERMS AND CONDITIONS OF EMPLOYMENT</h3>
    <div class="terms-box">
      <p>This Terms and Conditions Agreement governs the employment, enrollment, operational responsibilities, and Group Insurance Welfare Benefits between the Organization (hereinafter referred to as the "Company") and the undersigned employee/member (hereinafter referred to as the "Employee"). By accepting this offer and registering under the Labor Union Management System, you agree to abide by the following core terms:</p>
      <ol class="terms-list">
        <li><strong>Group Insurance Coverage (INR 2,00,000 to INR 20,00,000):</strong> Active members in good standing are covered under the Group Insurance &amp; Welfare Scheme from a minimum base sum insured of INR 2,00,000 up to INR 20,00,000 (Death: INR 2,00,000 to INR 20,00,000; Permanent Total Physical Disability: INR 2,00,000), subject to official verification.</li>
        <li><strong>Eligibility &amp; Tenure:</strong> Coverage is restricted to individuals aged <strong>18 to 54 years</strong> who have completed a minimum of <strong>6 continuous months</strong> of active service and verified attendance.</li>
        <li><strong>Policy Exclusions:</strong> Insurance benefits and claim payouts shall strictly NOT apply in cases of suicide, attempted suicide, intentional self-harm, murder, homicide, or unlawful/criminal acts.</li>
        <li><strong>Amendments &amp; Compliance:</strong> The Company reserves the right to reasonably modify, update, or amend these terms and conditions as necessary, with due notice.</li>
      </ol>
    </div>

    <!-- ==================== PAGE 2+ (FULL TERMS) ==================== -->
    <div class="page-break"></div>

    <div class="running-header">
      <div class="running-header-left">
        <h1>LABOR UNION MANAGEMENT SYSTEM</h1>
        <p>General Terms &amp; Conditions of Employment</p>
      </div>
      <img class="running-header-logo" src="${logoUrl}" alt="Labor Union Logo" />
    </div>

    <p>The Company and you together would be referred to as "parties" and individually as "party." Please read this document carefully before indicating your acceptance to the same.</p>

    <p><span class="bold-label">Remuneration:</span> Your fixed compensation shall be paid monthly and variable compensation is paid annually, in arrears. The company shall deduct tax at source at the time of making payment.</p>
    <p>In cases where Permanent Account Number (PAN) is not produced, highest tax rates will apply to all amounts on which tax is deductible at source under the applicable tax law.</p>

    <p><span class="bold-label">Reimbursement and Allowances:</span> You can claim tax benefit in case of admissible allowances and reimbursements (e.g., HRA, telephone and medical reimbursement etc.) upon submission of supporting invoices (bills) to the Company's satisfaction along with the reimbursement claim form in the prescribed format and within the timeline stipulated by the Company. The reimbursements will be processed as per the applicable Company's policies, which are subject to change without notice. The payments described above will not be further grossed up for taxes and you will be responsible for the payment of all taxes due with respect to such payments, which will be deducted at source as per the applicable law. In case of any under-withholding, you shall be responsible for paying the necessary tax and any interest/penalty thereon.</p>

    <p><span class="bold-label">Job Responsibilities:</span> You will be required to effectively carry out all duties and responsibilities assigned to you by your supervisor and authorized officer by the management to assign such duties and responsibilities. Your duties and responsibilities are outlined in job description attached as Annexure – III. However, you should be aware that you may be assigned work/tasks in addition to your job responsibilities, and you cannot expect your duties to remain unchanged throughout your employment by the management. We operate in a highly competitive environment and reserve the right to use our employees' skills to their best advantage. The same may be revised or changed upon your change in designation and/or department. During the course of Employment, if you are required to undergo certain specialized training, certification and/or skill up-gradation, at the cost, resource and expense of the Company, you shall be required to sign a training agreement or service agreement with the Company, and inter alia provide a commitment to work for the Company by executing Service-Bond.</p>

    <p><span class="bold-label">Working Hours:</span> You will be required to work up to <strong>"45 hours"</strong> a week and such other hours as may be reasonably required to complete your responsibilities. Your official working hours will be from 9AM hours till 6PM hours (or 9 Hours Per day), Monday to Friday which are inclusive of a lunch and Tea breaks, which may vary as per location. <strong><em>"All Saturdays &amp; Sundays"</em></strong> of every month will be an official off. Any changes made to your working hours shall be communicated to you by the management from time to time. Your remuneration is in payment for all hours which may be required to complete your responsibilities.</p>

    <p><span class="bold-label">Place/Transfer:</span> Your present place of work will be at 8th Floor (B-Block), Meenakshi Tech Park, Phase-2, Gachibowli, Hyderabad, Telangana 500032, India, but during the course of the service, you shall be liable to travel to other locations and/or be posted/transferred anywhere, temporarily or permanently, existing now or still to be formed, to serve any of the Company's Projects or any other establishment under the same management in India or outside, at the sole discretion of the management without adversely affecting your emoluments and general condition of service. You will be governed by the transfer rules prevailing in the company at that given point of time.</p>

    <p><span class="bold-label">Probation/Confirmation:</span> You will be on a probation period for <strong>6 months</strong> from the date of joining. Based on your performance and conduct, this period may be reduced, dispensed or extended at the discretion of the management and unless an order in writing is given to you, you shall not be deemed to have been confirmed.</p>

    <p><span class="bold-label">Career Growth:</span> During the course of Employment, you will be reviewed and appraised on the basis of your performance. If there is any elevation in job role/profile other than which you are specialized into, that is, Horizontal Growth in your Career, it shall be subject to Probationary period. Clause 5 shall be applicable in such case.</p>

    <p><span class="bold-label">Absence without Notice:</span> Absence without leave or prior approval of your superior or intimation to Human Resources or remaining absent beyond the period of leave originally granted or subsequently extended, shall result in voluntary termination of your employment without any notice or salary in lieu thereof or hold on salary disbursement, unless you return to work within 3 working days from the commencement of such absence and provide satisfactory explanation to management regarding such absence.</p>

    <p><span class="bold-label">Leave:</span> Employee has to prior apply for the Leave from his/her reporting officer. Leave can be claimed as of right once granted by the authority. Discretion is reserved to the authority empowered to grant leave to refuse or revoke leave at any time according to the exigencies of work.</p>
    <p>Employees are entitled to leave such as PL, CL, SL and Public Holidays. Public Holiday can be availed as &amp; when applicable. During the Probation period, employees are entitled to avail SL and CL on pro-rata basis and PL can be availed only after Confirmation of the Employee. Any additional sick leave/ casual Leave apart from actual granted to an employee shall be considered as Leave without Pay (LWP). You will be eligible to other benefits as per leave policies, applicable from time to time.</p>

    <h3 class="sub-heading">Notice Period:</h3>
    <p><span class="bold-label">Probation:</span> During probation or extended period(s) thereof, either party may terminate this agreement by giving <strong><em><u>Fifteen (15) days'</u></em></strong> notice or gross salary in lieu thereof. If you decide to resign during the probation period will be required to serve <strong><em><u>Fifteen (15)</u></em></strong> days' notice period or payment of an amount equivalent to seven day's gross salary in lieu thereof.</p>
    <p><span class="bold-label">Confirmation:</span> Post Confirmation, if you decide to resign, you will be liable to serve a <strong><em><u>Three (3)</u></em></strong> month notice period or payment of an amount equivalent to a month's gross salary in lieu of the notice period.</p>
    <p>However, only in special cases the management in its absolute discretion may waive the notice period, fully or in part or request to extend.</p>
    <p>Failure to serve your notice period as deemed mandatory as per company policies, notice pay and any other outstanding, which may be due from you, will be deducted from dues payable to you on separation and/ or recovered from you. In case the notice period is waived by the management, the waived notice period will not be considered for the purpose of remuneration and entitlements payable to you, if any. You will not be entitled to avail any Leave while serving the notice period and any leave shall be considered as Leave without Pay.</p>

    <p><span class="bold-label">Termination:</span> In course of your duty if found unsatisfactory in your performance and /or guilty of misconduct, you may be terminated with immediate effect. However under the following circumstances the company shall be entitled to terminate the services of the Employee with immediate effect and the employee shall not be entitled to any compensation, notice or salary in lieu thereof from the company:</p>
    <p>The employee is found to be involved in theft, sexual harassment, infringement of Intellectual Property Rights, disclosing Confidential Information to third Party.</p>
    <p>The employee becomes insane and / or incapable of performing his duties.</p>
    <p>Employees willfully disobey the lawful and reasonable orders of the company and remain abstain without leave and/or neglect in abiding by the Policies of the company as when issued for the employees.</p>
    <p>Wrongly conduct himself or is found taking part in any movement of propaganda which is detrimental to the interest and goodwill of the company.</p>
    <p>Is guilty of misconduct and there are issues of integrity.</p>
    <p>Gets himself engaged in dual employment ship either on payroll or on contractual basis.</p>
    <p>Any breach of the Agreements including the employment agreement entered by him with the company.</p>
    <p>Insubordination</p>
    <p>Involved in any illicit act (whether civil or criminal) before or after joining the company and that the management gains knowledge of the same.</p>
    <p>Concealment of any information which is directly or indirectly related to the employment conditions and the same is detrimental to the interest and goodwill of the company.</p>
    <p>If at any time in our opinion, which is final in this matter you are found non-performer or guilty of fraud, dishonesty, disobedience, breach, inaccuracy of any warranty, representation, covenant, infringement of any Intellectual Property Rights, disorderly behavior, negligence, indiscipline, absence from duty without permission or any other conduct considered by us deterrent to our interest or of violation of one or more terms of this letter, your services may be terminated with immediate effect without notice and salary and on account of reason of any of the acts or omission the company shall be entitled to recover the damages from you.</p>
    <p>In case of termination due to unsatisfactory performance and or misconduct, requests for notice settlements would not be entertained.</p>

    <h3 class="sub-heading">Resignation:</h3>
    <p>If the employee decides to leave the organization by resigning his position from joining, He / She should give the written resignation (formal letter/Email). Employee should serve the notice period as stated in Clause 9 of Notice Period hereof.</p>
    <p>During the Notice period the employee should prepare the handover documents which give the complete detail on the activities handled by the employee. The handover document should be given to management and the immediate manager (in-charge)/reporting authority.</p>
    <p>On satisfactory completion of handover / notice period, the relieving letter &amp; settlement if any will be given to the employee by the management.</p>
    <p>Once employee is relieved, they will get the relieving cum experience certificate. In case Employee seeks for PF withdrawal/transfer, Employee shall either process through online mode or through Company's HR department.</p>

    <p><span class="bold-label">Full and Final Settlement:</span> Full and Final settlement amount shall be paid within <strong><em><u>Ninety Days (90)</u></em></strong> days from your last working date. It will be paid to you by <strong><em><u>Cheque/NEFT</u></em></strong> only. The F&amp;F amount shall be calculated based on the monthly Attendance as per <strong><em>register/HRIS software/Biometric Records</em></strong>. Recovery/damages if any as per Clearance Form will be recovered and adjusted against F&amp;F payout. <strong><em>As per Leave policy any additional leaves availed during the service period will be adjusted and recovered in F&amp;F and the pending PLs will be en-cashed. In Case of Absconding or Non Returning of Assets, the company has right to stop the F&amp;F.</em></strong></p>

    <p><span class="bold-label">Retirement:</span> You shall automatically retire from the services of the company on attaining the age of 58 years on the basis of the age proof submitted by you, subject to your being medically and mentally fit.</p>

    <p><span class="bold-label">Benefits:</span> You shall be entitled to avail all benefits offered by our organization as per Company Policies subject to any change made by the Company from time to time.</p>

    <h3 class="sub-heading">Conflict of Interest:</h3>
    <p>You undertake that while in the employment with the Company and for a period of 24 months after separation from the Company, for any reason whatsoever, you will:</p>
    <p>Not start on your own or together with third party and/with Company's Clients proprietorship/ partnership/company/training or business consultancy or freelancing or develop products identical or similar to those of the Company for himself or for third party, on behalf of himself through a third person or any services in competition to business of the Company.</p>
    <p>Not to seek or obtain employment or consultancy directly or indirectly with any other company/ business entity/ organization or their associates/ affiliates, which are in competition with the Company and with the Company's Clients.</p>
    <p>Not to abet, solicit or endeavor to entice any employees, officers, agents, contractors, clients, and customers involved, associated and related directly or indirectly with the Company to leave their employment/contractual obligations, or to do any private trainings, consulting services or otherwise violate the policies of the Company or any of its subsidiaries.</p>
    <p>While employed with the Company, you agree to work on full time basis exclusively for the Company and agree that you shall neither be employed or engaged in any capacity in promoting, undertaking or carrying on any business nor take up any other employment or assignment or any office, honorary or for any consideration, in cash or in kind or otherwise, temporary, freelance or consultative in nature, without the prior written permission of our organization, failure to which will considered as a violation of the terms of employment mentioned herewith, leading to termination of your employment services, without notice or salary in lieu thereof.</p>
    <p>You will neither accept nor offer any present, commission or any sort of gratification in cash or kind from any person, party or firm or company having dealings with the Company without the permissions in writing.</p>
    <p>You will not (except in the normal course of the Company's business) publish any article or statement, deliver any lecture or broadcast or make any communication to the press, including magazine publication relating to Company's products or to any matter with which Company may be concerned, unless you have previously obtained the written permission from the Company.</p>
    <p>You further acknowledge that monetary damages may not alone be a sufficient remedy for unauthorized disclosure of Confidential Information and Company shall be entitled to seek all remedies and damages available in law and equity, including but not limited to such injunctive relief as may be deemed proper by a court of competent jurisdiction.</p>

    <h3 class="sub-heading">Confidentiality:</h3>
    <p>You agree that the Company has the complete ownership of its "confidential information" regardless of form (written/electronic/oral) or marking or storage, and you shall keep all such confidential information secret. "Confidential information" includes but not limited to the following:</p>
    <p>Company's archives in any formats, technical or manual, including but not limited to contracts, personnel archives, processes, data, administrative documents, data transactions, lists of suppliers, clients and prospective customers etc.; Company's technical materials, including but not limited to all development plans, development prospectuses, technical files, data in any format, technical diagrams, drawings, formulas, models and relevant technical articles, technical reports, matters relating to project initiatives and designs, etc. owned by Company;</p>
    <p>Company's sales materials, including but not limited to all quality management methods, pricing methods, sales methods, customers' materials, etc. owned by Company. Information about costs, profits, pricing, policies, markets, sales, suppliers, customers (e.g., names and addresses), product plans, and marketing concepts, processes, formats plans or strategies.</p>
    <p>Company's financial materials, including but not limited to all bank account materials, stockholders' materials, investment background, etc. owned by Company.</p>
    <p>Matters of a human resources nature such as employment/contractual policies and practices, personnel, including individual names, addresses, and telephone numbers, compensation, and employee benefits.</p>
    <p>Processes and procedures which are reasonably sufficient to ensure that all transmissions of documents are authorized and to protect its business records and data from improper access.</p>
    <p>All the intellectual property rights whether present or future (including those exclusively owned by Company, those owned by Company and other companies or those owned by Company now and developed by Company in the future); trade secret processes or devices, know-how, data, formulas, inventions (whether or not patentable or copyrighted), specifications and characteristics of products or services planned or being developed, and research subjects, methods and results. Technical information contemplated, developed and accomplished by employees of Company; Any third party's confidential information which Company has the responsibility to keep confidential pursuant to laws and agreements between Company and such third party; Unprotected information: Information acquired from the public media, Information that Company legitimately obtains from a third party with whom Company has never signed a confidentiality agreement;</p>
    <p>and Further, all of the Company's Clients data, products, processes, concepts or strategies, Intellectual Property Right, Information whether oral, written, product catalogue, etc. which shall be disclosed to you or you come across the same through any of your co-employees or third party during your employment with the Company and thereafter shall be kept confidential at all times and not to be disclosed with any third party.</p>
    <p>Any other information that Companies claims and/or information of the nature that a reasonable person would understand its owner would not want it disclosed to the public shall be treated as confidential.</p>

    <p><span class="bold-label">Implementation of confidential information:</span></p>
    <p>You have the responsibility and duty to keep confidential all confidential information and to abide by and strictly implement all confidentiality regulations. You shall not provide or disclose confidential information to any third parties (including irrelevant employees/agents of the Company) without the Company's written approval. You shall not use confidential information for any purpose other than for fulfilling the Company's assignments or responsibilities. You shall not copy, transfer, or use confidential information other than for the purposes of job requirements. If confidential information has to be copied due to work requirements, the copies (including but not limited to files, discs, CDs, pen drives, computer memories, etc.) are exclusively owned by Company and you shall clearly mark the copies and protect and manage the copies. You shall not take any media carrying confidential information out of Company's offices without Company's written approval. You shall not talk about the content of any confidential information in public or through public media (including but not limited to telephones, e-mail, internet etc.).</p>

    <p><span class="bold-label">Return and destruction of confidential files:</span></p>
    <p>You shall return or destroy confidential information at the request of the Company. If Company does not set forth specific requirements, you shall return confidential information to Company within three working days after the use of the confidential information. You shall be responsible for safekeeping and return in good condition and order all the Company property, which may be in your use, custody or charge.</p>
    <p>When you terminate the employment with Company, you shall return all original files and copies that contain, represent, display, record or constitute confidential information and/or intellectual property rights including but not limited to electronic devices, records, data, notes, reports, proposals, business cards, letters, specifications, drawings, equipment, materials, etc. to Company.</p>
    <p>You further acknowledge that monetary damages may not alone be a sufficient remedy for unauthorized disclosure of Confidential Information and Company shall be entitled to seek all remedies and damages available in law and equity, including but not limited to such injunctive relief as may be deemed proper by a court of competent jurisdiction.</p>

    <h3 class="sub-heading">Intellectual Property Rights:</h3>
    <p><span class="bold-label"><u>Technical Information:</u></span></p>
    <p>During the period when you are employed and/or engaged on a contractual/advisory/consultancy basis by Company and after both Parties terminate their employment/contractual/consultancy relationship, all technical information, including, but not limited to, discoveries, inventions, know-how, ideas, concepts, processes, formats, products, data, methods and innovations (hereinafter referred to as "Technical Information"), related to the businesses, consultancy services, products, programs and services for Company that are contemplated, developed and accomplished by you, whether independently or jointly with others, shall be deemed Company's Technical Information and absolute property, and all the corresponding rights including intellectual property rights shall belong solely to Company.</p>
    <p>You agree to record and keep the technical information developed by Company, whether independently or jointly with others, according to the formats or methods required by Company while you are employed/engaged by Company with utmost care. These materials belong to the Company exclusively and Company has the right to retrieve the above-mentioned materials at any time.</p>

    <p><span class="bold-label">Application for Intellectual Property Rights:</span></p>
    <p>You agree to help Company or Company's agents, at Company's expense, to protect Company's interests in the aforesaid technical information and their related intellectual property rights by appropriate means in any country, including by disclosing all relevant information and data and by executing all relevant legal documents. You agree that the relevant legal documents executed according to the aforesaid obligations shall survive the termination of the employment/contractual/consultancy relationship between the Parties. If you fail to sign the relevant legal documents due to psychological, physical or any other reasons, you agree to delegate Company or Company's authorized person or agents as your proxy to sign the aforesaid legal documents on behalf of you and to exercise other activities permitted by laws in order to obtain relevant patents, copyrights and other intellectual property rights. The actions of the persons delegated by you shall have the same binding effect as your action.</p>

    <p><span class="bold-label">Prior information:</span></p>
    <p>You shall list all your inventions, original works with copyrights, improvements, renovations and other business secrets (hereinafter referred to as "prior achievement") that are related to the businesses, products and research and development of Company but not transferred to Company prior to your employment/contract/consultancy by Company, as an attachment to this agreement. You agree that you shall not have any "prior achievement" if you do not list such prior achievement as an attachment to this agreement. During the period you are employed/contracted by Company, if you introduce any "prior achievement" in which you have ownership or interests in the products, processes, formats and machines of Company, you agree to give Company non-exclusive, irrevocable, permanent and global permission to produce, revise, use or sell the above products, processes, machines or related "prior achievement" and Company shall not be required to pay any fees to you.</p>

    <h3 class="sub-heading">Limitation of Liability and Indemnity:</h3>
    <p>Neither party shall be liable to the other party for any indirect, incidental, contingent, consequential, punitive, exemplary, special or similar damages, including but not limited to, loss of profits or loss of data, whether incurred as a result of negligence or otherwise, irrespective of whether either party has been advised of the possibility of the incurrence by the other Party of any such damages.</p>
    <p>The Company's liability arising out of or in connection with this Letter, whether based in contract, tort (including negligence and strict liability) or otherwise, shall not exceed the amount paid by the Company to you for a period of <strong><em><u>three (3) months</u></em></strong> preceding the cause of action.</p>
    <p>You agree and undertake to indemnify and keep indemnified Company and its directors, officers, servants, agents, consultants and employees against all losses, costs, expenses, claims, liabilities, actions, proceedings, demands, damages whatsoever, which may be brought against or incurred or suffered or awarded or paid (including the costs of litigation and attorneys' fees) by the Company, its directors, officers, servants, agents, consultants or employees or any other person on their behalf in respect of or arising out of any breach of terms of appointment, non-performance or inaccuracy of any warranty, representation, covenant, infringement of any Intellectual Property Rights etc. hereinbefore given on your part or out of any claim by a third party based on facts, which if substantiated would constitute a breach or non-performance of such warranties.</p>

    <h3 class="sub-heading">Miscellaneous:</h3>
    <p><span class="bold-label">Notice:</span> Any notice or communication required or allowed under this agreement, regardless of the communication method, shall take effect upon actual delivery. The "actual delivery" refers to the arrival of any notice at the legal domicile, residence or mailing address, email ids of the receiving Party as per Company's records. If you alter your notification address or mailing or emailing address, you shall notify the Company of your new address within three days after the alteration. Otherwise, you shall be held responsible for all consequent legal liabilities.</p>
    <p><span class="bold-label">Entire Agreement:</span> This agreement and all of its appendices constitute the entire agreement agreed upon by you and supersedes all prior oral or written negotiations, representations or agreements reached by you.</p>
    <p><span class="bold-label">Validity:</span> This agreement shall be effective until the employment/contractual relationship between both Parties is terminated. However, clauses pertaining to non-competition, non-solicited, confidentiality, IPR shall survive during the subsistence and thereafter as contemplated herein shall be handled according to this agreement.</p>
    <p><span class="bold-label">Waiver:</span> If Company does not exercise its rights or take actions in response to the defaulting acts of you, it shall not be regarded as renouncing its rights or abstaining from pursuing investigating and affixing defaulting responsibilities or duties of you. All renouncements of rights must be in writing.</p>
    <p><span class="bold-label">Policies:</span> The company has established a variety of policies and standards that ensure a safe, enjoyable working environment. During the period of your employment with us, you agree to be bound by these policies and standards, and any future policies and standards that are reasonably introduced by the Company.</p>
    <p><span class="bold-label">Non-Disparagement:</span> During the term of your employment with the Company and at all times thereafter, you will not make any false, defamatory or disparaging statements about the Company, or the employees, officers or directors of the Company that are reasonably likely to cause damage to any such entity or person.</p>
    <p><span class="bold-label">Rights to Injunctive Relief:</span> You agree and acknowledge that any violation of the provisions of Confidentiality, Intellectual Property Rights, Non-Compete, Non-Solicitation, or Insubordination causes irreparable harm to the Company for which monetary damages alone would not be an adequate remedy. Accordingly, the Company shall be entitled to seek and obtain equitable relief, including temporary and permanent injunctions, specific performance, and any other remedies available at law or in equity, without the necessity of posting a bond.</p>
    <p><span class="bold-label">Governing Law and Arbitration:</span> This Agreement shall be governed and construed by the laws of India and Courts situated at <strong><em><u>Hyderabad</u></em></strong> shall have exclusive jurisdiction. Any dispute, claim or controversy arising under or relating to this Employment terms/conditions of whatsoever nature shall be resolved through binding arbitration administered in Hyderabad under the Indian Arbitration and Conciliation Act, 1996 by a sole arbitrator appointed mutually by the parties.</p>
    <p><span class="bold-label">Medical Fitness:</span> You declare that you are medically fit to carry out the duties expected of you by the Company. You represent that you do not have any contagious diseases or medical conditions that prevent the fulfillment of professional duties assigned to you.</p>
    <p><span class="bold-label">Separation &amp; Loan Settlements:</span> Upon separation/termination of your employment, you shall repay all amounts given by the Company by way of loans, salary advances, training expenses, or asset damages, and the Company is entitled to adjust the same from your full and final settlement.</p>

    <p style="margin-top:12px;"><strong>Please sign each page of the duplicate copy of this letter signifying your acceptance to all the above terms and conditions set out herein.</strong></p>
    <p><strong>We welcome you to the family and sincerely hope that your period of service with us will be long, pleasant and of mutual benefit.</strong></p>

    <div class="sign-grid">
      <div class="sign-col">
        <div><strong>For LABOR UNION MANAGEMENT SYSTEM / VR PI TECH SOLUTIONS LLP</strong></div>
        <div class="sign-line">Authorized Signatory &amp; Seal</div>
      </div>
      <div class="sign-col">
        <div><strong>Candidate Acceptance:</strong></div>
        <div class="sign-line">Name: ${safeName}<br/>Date: ${currentDateDDMMYYYY}</div>
      </div>
    </div>

    <!-- ==================== ANNEXURE PAGE ==================== -->
    <div class="page-break"></div>

    <div class="running-header">
      <div class="running-header-left">
        <h1>LABOR UNION MANAGEMENT SYSTEM</h1>
        <p>Annexure - Detailed Compensation &amp; Deductions Structure</p>
      </div>
      <img class="running-header-logo" src="${logoUrl}" alt="Labor Union Logo" />
    </div>

    <h3 class="sub-heading" style="text-align:center; text-decoration:underline; margin-top:4px;">Annexure</h3>
    <p>The gross salary of the employee for every month is as follows:</p>

    <table class="annexure-table">
      <thead>
        <tr class="banner-green">
          <th colspan="3">GROSS SALARY CALCULATIONS</th>
        </tr>
        <tr class="col-header">
          <th style="text-align:left;">Particulars</th>
          <th class="num">Monthly</th>
          <th class="num">Yearly</th>
        </tr>
      </thead>
      <tbody>
        <tr class="row-highlight">
          <td>Gross</td>
          <td class="num">${fmt(monthlyGross)}</td>
          <td class="num">${fmt(yearlyGross)}</td>
        </tr>
        <tr><td>Basic</td><td class="num">${fmt(basicMonthly)}</td><td class="num">${fmt(basicMonthly * 12)}</td></tr>
        <tr><td>House Rent Allowance (HRA)</td><td class="num">${fmt(hraMonthly)}</td><td class="num">${fmt(hraMonthly * 12)}</td></tr>
        <tr><td>LTA</td><td class="num">${fmt(ltaMonthly)}</td><td class="num">${fmt(ltaMonthly * 12)}</td></tr>
        <tr><td>Insurance</td><td class="num">${fmt(insuranceMonthly)}</td><td class="num">${fmt(insuranceMonthly * 12)}</td></tr>
        <tr class="row-total">
          <td>Total Amount (CTC)</td>
          <td class="num">${fmt(monthlyGross)}</td>
          <td class="num">${fmt(yearlyGross)}</td>
        </tr>
        <tr class="banner-green">
          <th colspan="3">DEDUCTIONS</th>
        </tr>
        <tr><td>Professional Tax</td><td class="num">${fmt(profTaxMonthly)}</td><td class="num">${fmt(profTaxMonthly * 12)}</td></tr>
        <tr><td>Insurance</td><td class="num">0.00</td><td class="num">${fmt(insuranceMonthly * 12)}</td></tr>
        <tr><td>Other Deductions</td><td class="num">${fmt(otherDedMonthly)}</td><td class="num">${fmt(otherDedMonthly * 12)}</td></tr>
        <tr class="row-total">
          <td>Total Deductions</td>
          <td class="num">${fmt(totalDedMonthly)}</td>
          <td class="num">${fmt(totalDedYearly)}</td>
        </tr>
        <tr class="row-highlight">
          <td>Net Take-Home Salary (In-Hand)</td>
          <td class="num">&#8377;${fmt(netMonthly)}</td>
          <td class="num">&#8377;${fmt(netYearly)}</td>
        </tr>
      </tbody>
    </table>

    <div class="declaration-box">
      <strong>Employee Acceptance Declaration:</strong><br/>
      I accept the aforesaid terms &amp; conditions and this offer of employment. I shall keep the contents of this document confidential and agree to join on or before the agreed date.
    </div>

    <div class="sign-grid">
      <div class="sign-col">
        <div><strong>For LABOR UNION MANAGEMENT SYSTEM / VR PI TECH SOLUTIONS LLP</strong></div>
        <div class="sign-line">Authorized Signatory &amp; Seal</div>
      </div>
      <div class="sign-col">
        <div><strong>Candidate Signature:</strong></div>
        <div class="sign-line">Name: ${safeName}<br/>Date: ${currentDateDDMMYYYY}</div>
      </div>
    </div>

    <div class="office-grid">
      <div class="office-col">
        <strong>Head Quarters:</strong><br/>
        2-27-163, Gandhi Nagar, Near Jammi Chettu, Wanaparthy, Telangana, India 509103.<br/>
        Phone no.: (+91) 8790946714
      </div>
      <div class="office-col">
        <strong>INDIA (Hyderabad):</strong><br/>
        8th Floor (B-Block), Meenakshi Tech Park, Phase-2, Gachibowli, Hyderabad, Telangana 500032, India.<br/>
        Phone no.: (+91) 8790946714
      </div>
      <div class="office-col">
        <strong>USA:</strong><br/>
        5 Green-tree Centre, Dr 525, Route 73, STE 104, Burlington City, New Jersey 08053.<br/>
        Phone no.: +1 646-741-8264
      </div>
    </div>
  </div>
</body>
</html>`;
}
