import { jsPDF } from 'jspdf';
import type {
  EducationItem,
  ExperienceItem,
  ProfileData,
  SkillItem,
} from '../types/portfolio.ts';

export function generateCvPdf(
  profile: ProfileData,
  experiences: ExperienceItem[],
  education: EducationItem[],
  skills: SkillItem[],
): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 48;
  const maxWidth = pageWidth - margin * 2;
  let y = 52;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 48) {
      doc.addPage();
      y = 52;
    }
  };

  const drawSectionHeading = (title: string) => {
    ensureSpace(36);
    y += 8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(29, 78, 216);
    doc.text(title.toUpperCase(), margin, y);
    y += 5;
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.75);
    doc.line(margin, y, pageWidth - margin, y);
    y += 14;
  };

  const writeWrapped = (text: string, fontSize = 10, color: [number, number, number] = [51, 65, 85], bold = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(color[0], color[1], color[2]);
    const lines = doc.splitTextToSize(text, maxWidth) as string[];
    for (const line of lines) {
      ensureSpace(fontSize + 5);
      doc.text(line, margin, y);
      y += fontSize + 4;
    }
  };

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(15, 23, 42);
  doc.text(profile.fullName, margin, y);
  y += 20;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.setTextColor(29, 78, 216);
  doc.text(`${profile.designation} · ${profile.company}`, margin, y);
  y += 16;

  const contactParts: string[] = [];
  if (profile.location) contactParts.push(profile.location);
  if (profile.showPublicContact && profile.publicPhone) contactParts.push(`Phone: ${profile.publicPhone}`);
  if (profile.showPublicContact && profile.publicEmail) contactParts.push(`Email: ${profile.publicEmail}`);
  if (contactParts.length > 0) {
    writeWrapped(contactParts.join('  |  '), 9.5, [71, 85, 105]);
  }
  y += 4;

  // Profile Summary
  drawSectionHeading('Professional Profile');
  writeWrapped(profile.aboutBio || profile.heroSummary, 10);

  // Experience
  if (experiences.length > 0) {
    drawSectionHeading('Professional Experience');
    for (const exp of experiences) {
      ensureSpace(44);
      const dateSpan = exp.startDate
        ? `${exp.startDate} – ${exp.isCurrent ? 'Present' : exp.endDate || 'Present'}`
        : exp.isCurrent
          ? 'Current Role'
          : '';
      writeWrapped(
        `${exp.designation} — ${exp.organization}${dateSpan ? ` (${dateSpan})` : ''}`,
        10.5,
        [15, 23, 42],
        true,
      );
      if (exp.summary) {
        writeWrapped(exp.summary, 9.5, [51, 65, 85]);
      }
      for (const item of exp.responsibilities) {
        writeWrapped(`• ${item}`, 9.5, [51, 65, 85]);
      }
      y += 4;
    }
  }

  // Education
  if (education.length > 0) {
    drawSectionHeading('Education');
    for (const edu of education) {
      ensureSpace(40);
      writeWrapped(`${edu.degree} — ${edu.institution}`, 10.5, [15, 23, 42], true);
      const meta = [edu.departmentOrGroup, edu.board, edu.result ? `Result: ${edu.result}` : '', edu.yearOrStatus]
        .filter(Boolean)
        .join(' · ');
      if (meta) {
        writeWrapped(meta, 9.5, [71, 85, 105]);
      }
      y += 4;
    }
  }

  // Skills grouped by category
  const publicSkills = skills.filter((s) => s.isPublic);
  if (publicSkills.length > 0) {
    drawSectionHeading('Skills & Competencies');
    const grouped = new Map<string, string[]>();
    for (const skill of publicSkills) {
      const list = grouped.get(skill.categoryName) ?? [];
      list.push(skill.name);
      grouped.set(skill.categoryName, list);
    }
    for (const [cat, items] of grouped.entries()) {
      writeWrapped(`${cat}: ${items.join(', ')}`, 9.5, [51, 65, 85]);
    }
  }

  // Personal Strengths & Languages
  if (profile.strengths.length > 0 || profile.languages.length > 0) {
    drawSectionHeading('Personal Strengths & Languages');
    if (profile.strengths.length > 0) {
      writeWrapped(`Strengths: ${profile.strengths.join(', ')}`, 9.5);
    }
    if (profile.languages.length > 0) {
      writeWrapped(`Languages: ${profile.languages.join(', ')}`, 9.5);
    }
  }

  const safeFile = `${profile.fullName.replace(/[^a-zA-Z0-9]+/g, '_')}_CV.pdf`;
  doc.save(safeFile);
}
