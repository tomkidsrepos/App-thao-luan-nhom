import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  BorderStyle,
} from 'docx';
import { saveAs } from 'file-saver';

export function formatTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

export function formatDateTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Nếu nhiều thiết bị khác nhau cùng chọn 1 tên nhóm giống nhau trong cùng phiên,
 * tự động thêm tiền tố phụ [#1], [#2]... (xếp ổn định theo thời gian nộp đầu tiên)
 * để dễ phân biệt trên Admin, máy chiếu và file Word/PDF.
 */
export function enrichSubmissionsWithDuplicatePrefix(submissions) {
  if (!Array.isArray(submissions) || submissions.length === 0) return [];

  const groupsByName = new Map();
  submissions.forEach((item) => {
    const key = (item.groupName || '').trim().toLowerCase();
    if (!groupsByName.has(key)) groupsByName.set(key, []);
    groupsByName.get(key).push(item);
  });

  const prefixById = new Map();
  groupsByName.forEach((items) => {
    if (items.length > 1) {
      const sorted = [...items].sort(
        (a, b) => (a.submittedAt || a.updatedAt || 0) - (b.submittedAt || b.updatedAt || 0)
      );
      sorted.forEach((item, idx) => {
        prefixById.set(item.id, `[#${idx + 1}]`);
      });
    }
  });

  return submissions.map((item) => {
    const prefix = prefixById.get(item.id);
    const baseName = item.groupName || 'Nhóm chưa đặt tên';
    return {
      ...item,
      rawGroupName: baseName,
      groupName: prefix ? `${prefix} ${baseName}` : baseName,
      duplicatePrefix: prefix || null,
    };
  });
}

export function sortSubmissions(submissions, sortBy = 'time_desc') {
  if (!Array.isArray(submissions)) return [];
  const list = [...submissions];

  if (sortBy === 'group') {
    return list.sort((a, b) => {
      const nameA = (a.rawGroupName || a.groupName || '').trim();
      const nameB = (b.rawGroupName || b.groupName || '').trim();
      const cmp = nameA.localeCompare(nameB, 'vi', { numeric: true, sensitivity: 'base' });
      if (cmp !== 0) return cmp;
      return (a.submittedAt || a.updatedAt || 0) - (b.submittedAt || b.updatedAt || 0);
    });
  }

  if (sortBy === 'time_asc') {
    return list.sort(
      (a, b) => (a.submittedAt || a.updatedAt || 0) - (b.submittedAt || b.updatedAt || 0)
    );
  }

  // default: time_desc (mới nhất lên đầu)
  return list.sort(
    (a, b) => (b.updatedAt || b.submittedAt || 0) - (a.updatedAt || a.submittedAt || 0)
  );
}

export async function exportSubmissionsToWord(session, submissions, sortBy = null) {
  if (!submissions || submissions.length === 0) return;
  const ordered = sortBy ? sortSubmissions(submissions, sortBy) : submissions;

  const children = [
    new Paragraph({
      text: session?.title || `Kết quả thảo luận nhóm (${session?.id || ''})`,
      heading: HeadingLevel.HEADING_1,
      alignment: AlignmentType.CENTER,
      spacing: { after: 120 },
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 320 },
      children: [
        new TextRun({
          text: `Mã phiên: ${session?.id || ''}  |  Thời gian xuất: ${formatDateTime(Date.now())}  |  Số nhóm: ${ordered.length}`,
          color: '475569',
          size: 20,
        }),
      ],
    }),
  ];

  ordered.forEach((item, index) => {
    children.push(
      new Paragraph({
        spacing: { before: 240, after: 80 },
        border: {
          bottom: { color: 'CBD5E1', space: 4, style: BorderStyle.SINGLE, size: 6 },
        },
        children: [
          new TextRun({
            text: `${index + 1}. ${item.groupName || 'Nhóm chưa đặt tên'}`,
            bold: true,
            size: 28,
            color: '1E3A8A',
          }),
          new TextRun({
            text: item.updatedAt ? `   (Cập nhật: ${formatDateTime(item.updatedAt)})` : '',
            size: 18,
            color: '64748B',
          }),
        ],
      })
    );

    if (item.taskPrompt) {
      children.push(
        new Paragraph({
          spacing: { before: 80, after: 60 },
          children: [
            new TextRun({
              text: 'Yêu cầu / Câu hỏi thảo luận: ',
              bold: true,
              size: 22,
              color: '334155',
            }),
          ],
        })
      );
      item.taskPrompt.split('\n').forEach((line) => {
        children.push(
          new Paragraph({
            spacing: { after: 40 },
            children: [
              new TextRun({
                text: line,
                italics: true,
                size: 22,
                color: '475569',
              }),
            ],
          })
        );
      });
    }

    children.push(
      new Paragraph({
        spacing: { before: 100, after: 60 },
        children: [
          new TextRun({
            text: 'Kết quả thảo luận:',
            bold: true,
            size: 22,
            color: '0F172A',
          }),
        ],
      })
    );

    const contentLines = (item.content || '(Chưa có nội dung)').split('\n');
    contentLines.forEach((line) => {
      children.push(
        new Paragraph({
          spacing: { after: 60 },
          children: [
            new TextRun({
              text: line,
              size: 22,
              color: '0F172A',
            }),
          ],
        })
      );
    });
  });

  const doc = new Document({
    sections: [
      {
        properties: {},
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const safeId = (session?.id || 'thao-luan').replace(/[^a-zA-Z0-9_-]/g, '');
  saveAs(blob, `Ket-qua-thao-luan-${safeId}.docx`);
}
