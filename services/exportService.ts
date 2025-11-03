// FIX: Corrected import path
import { TimetableData, ExportOptions, Day } from '../types';
import { SLOT_DURATION_MINUTES } from '../constants';

// PapaParse, jsPDF, and html2canvas are loaded from index.html
declare const Papa: any;
declare const jspdf: any;
declare const html2canvas: any;


function formatICSDate(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
}

export const exportScheduleToJSON = (data: TimetableData) => {
    const jsonString = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `ders_programi_kayit.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};

export const exportToCSV = (data: TimetableData, options: ExportOptions) => {
    const { assignments, dataMaps } = data;
    
    const filteredAssignments = assignments.filter(assignment => {
        if (options.scope === 'all') return true;
        if (!options.scopeId) return true;

        const section = dataMaps.sections.get(assignment.sectionId);
        if (!section) return false;
        const course = dataMaps.courses.get(section.courseId);
        if (!course) return false;

        switch (options.scope) {
            case 'department': return course.departmentId === options.scopeId;
            case 'instructor': return section.instructorId === options.scopeId;
            case 'room': return assignment.roomId === options.scopeId;
            case 'studentGroup': return section.studentGroupId === options.scopeId;
            default: return false;
        }
    });

    const rows = filteredAssignments.map(assignment => {
        const section = dataMaps.sections.get(assignment.sectionId);
        const course = section ? dataMaps.courses.get(section.courseId) : null;
        const instructor = section ? dataMaps.instructors.get(section.instructorId) : null;
        const room = dataMaps.rooms.get(assignment.roomId);
        const timeslot = dataMaps.timeslots.get(assignment.timeslotId);
        const department = course ? dataMaps.departments.get(course.departmentId) : null;

        const formatTime = (minutes: number) => {
            const h = Math.floor(minutes / 60).toString().padStart(2, '0');
            const m = (minutes % 60).toString().padStart(2, '0');
            return `${h}:${m}`;
        };

        const startTime = timeslot ? formatTime(timeslot.startMin) : '';
        const endTime = timeslot && section ? formatTime(timeslot.startMin + section.duration * SLOT_DURATION_MINUTES) : '';

        return {
            'Gün': timeslot?.dayOfWeek || '',
            'Başlangıç Saati': startTime,
            'Bitiş Saati': endTime,
            'Bölüm': department?.name || '',
            'Ders Kodu': course?.code || '',
            'Ders Adı': course?.name || '',
            'Hoca': instructor?.name || '',
            'Oda': room?.name || '',
            'Öğrenci Sayısı': section?.studentCount || 0,
        };
    }).sort((a, b) => {
        const dayOrder: Day[] = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma'];
        const dayCompare = dayOrder.indexOf(a.Gün as Day) - dayOrder.indexOf(b.Gün as Day);
        if (dayCompare !== 0) return dayCompare;
        return a['Başlangıç Saati'].localeCompare(b['Başlangıç Saati']);
    });
    
    // Add UTF-8 BOM for Excel compatibility with Turkish characters
    const BOM = "\uFEFF";
    const csv = Papa.unparse(rows);
    const blob = new Blob([BOM + csv], { type: 'text/csv;charset=utf-8;' });
    
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `ders_programi_${options.scope}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};


export const exportToICS = (data: TimetableData, options: ExportOptions) => {
  const { dataMaps } = data;
  const termStartDate = new Date('2025-09-15T00:00:00Z'); // Example start date
  const dayMap: Record<string, number> = { 'Pazartesi': 1, 'Salı': 2, 'Çarşamba': 3, 'Perşembe': 4, 'Cuma': 5 };

  let icsString = `BEGIN:VCALENDAR
PRODID:-//MyTimetableApp//EN
VERSION:2.0
CALSCALE:GREGORIAN
`;

  const filteredAssignments = data.assignments.filter(assignment => {
      if (options.scope === 'all') return true;
      if (!options.scopeId) return true;

      const section = dataMaps.sections.get(assignment.sectionId);
      if (!section) return false;
      const course = dataMaps.courses.get(section.courseId);
      if (!course) return false;

      switch (options.scope) {
          case 'department':
              return course.departmentId === options.scopeId;
          case 'instructor':
              return section.instructorId === options.scopeId;
          case 'room':
              return assignment.roomId === options.scopeId;
           case 'studentGroup': 
              return section.studentGroupId === options.scopeId;
          default:
              return false;
      }
  });


  filteredAssignments.forEach(assignment => {
    const section = dataMaps.sections.get(assignment.sectionId);
    const course = section ? dataMaps.courses.get(section.courseId) : null;
    const timeslot = dataMaps.timeslots.get(assignment.timeslotId);

    if (!section || !course || !timeslot) return;

    const dayOffset = dayMap[timeslot.dayOfWeek] - termStartDate.getUTCDay();
    const eventDate = new Date(termStartDate);
    eventDate.setUTCDate(termStartDate.getUTCDate() + dayOffset);

    const startHour = Math.floor(timeslot.startMin / 60);
    const startMinute = timeslot.startMin % 60;
    const endMin = timeslot.startMin + section.duration * SLOT_DURATION_MINUTES;
    const endHour = Math.floor(endMin / 60);
    const endMinute = endMin % 60;

    eventDate.setUTCHours(startHour, startMinute, 0, 0);
    const startDate = new Date(eventDate);
    eventDate.setUTCHours(endHour, endMinute, 0, 0);
    const endDate = new Date(eventDate);
    
    const uid = `${assignment.id}@timetable.app`;
    const summary = `${course.code} - ${course.name}`;
    const room = dataMaps.rooms.get(assignment.roomId)?.name || '';
    const instructor = dataMaps.instructors.get(section.instructorId)?.name || '';
    const description = `Öğretim Görevlisi: ${instructor}\\nOda: ${room}`;

    icsString += `BEGIN:VEVENT
UID:${uid}
DTSTAMP:${formatICSDate(new Date())}
DTSTART:${formatICSDate(startDate)}
DTEND:${formatICSDate(endDate)}
SUMMARY:${summary}
LOCATION:${room}
DESCRIPTION:${description}
RRULE:FREQ=WEEKLY;COUNT=14
END:VEVENT
`;
  });

  icsString += 'END:VCALENDAR';

  const blob = new Blob([icsString], { type: 'text/calendar;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `ders_programi_${options.scope}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export const exportToPDF = async (element: HTMLElement, options: ExportOptions, addToast: (options: { message: string; type: 'info' | 'error' | 'success' }) => void) => {
    if (!element) {
        addToast({ message: 'Dışa aktarılacak program bulunamadı.', type: 'error' });
        return;
    }
    addToast({ message: 'PDF oluşturuluyor, lütfen bekleyin...', type: 'info' });

    try {
        const originalBackgroundColor = element.style.backgroundColor;
        // Ensure the background is white for printing
        element.style.backgroundColor = 'white';

        const canvas = await html2canvas(element, {
            scale: 2,
            useCORS: true,
            logging: false,
            // Capture the entire scrollable area, not just the visible part
            width: element.scrollWidth,
            height: element.scrollHeight,
            windowWidth: element.scrollWidth,
            windowHeight: element.scrollHeight,
        });

        // Restore original background color
        element.style.backgroundColor = originalBackgroundColor;

        const imgData = canvas.toDataURL('image/png');
        const { jsPDF } = jspdf;
        
        const pdf = new jsPDF({
            orientation: 'p', // portrait
            unit: 'pt',
            format: 'a4'
        });

        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();
        const canvasWidth = canvas.width;
        const canvasHeight = canvas.height;
        const ratio = canvasWidth / pdfWidth;
        const totalPDFPages = Math.ceil(canvasHeight / (ratio * pdfHeight));

        for (let i = 0; i < totalPDFPages; i++) {
            if (i > 0) {
                pdf.addPage();
            }
            // The y-coordinate needs to be negative to move the image "up" on the page
            const yPos = - (i * pdfHeight * ratio);
            pdf.addImage(imgData, 'PNG', 0, yPos / ratio, pdfWidth, canvasHeight / ratio, undefined, 'FAST');
        }
        
        const fileName = options.scopeId ? `${options.scope}_${options.scopeId}` : options.scope;
        pdf.save(`ders_programi_${fileName}.pdf`);
        addToast({ message: 'PDF başarıyla oluşturuldu!', type: 'success' });
    } catch (error) {
        console.error("PDF oluşturma hatası:", error);
        addToast({ message: 'PDF oluşturulurken bir hata oluştu.', type: 'error' });
    }
};

export const exportToPNG = async (element: HTMLElement, options: ExportOptions, addToast: (options: { message: string; type: 'info' | 'error' | 'success' }) => void) => {
    if (!element) {
        addToast({ message: 'Dışa aktarılacak program bulunamadı.', type: 'error' });
        return;
    }
    addToast({ message: 'Görüntü oluşturuluyor, lütfen bekleyin...', type: 'info' });

    try {
        const canvas = await html2canvas(element, {
            scale: 2,
            useCORS: true,
            logging: false,
            width: element.scrollWidth,
            height: element.scrollHeight,
            windowWidth: element.scrollWidth,
            windowHeight: element.scrollHeight,
        });

        const link = document.createElement('a');
        const fileName = options.scopeId ? `${options.scope}_${options.scopeId}` : options.scope;
        link.download = `ders_programi_${fileName}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
        
        addToast({ message: 'Görüntü başarıyla oluşturuldu!', type: 'success' });
    } catch (error) {
        console.error("PNG oluşturma hatası:", error);
        addToast({ message: 'Görüntü oluşturulurken bir hata oluştu.', type: 'error' });
    }
};