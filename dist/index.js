"use strict";
// ======== БАЗОВІ ТИПИ ========
Object.defineProperty(exports, "__esModule", { value: true });
exports.cancelLesson = exports.reassignClassroom = exports.getMostPopularCourseType = exports.getClassroomUtilization = exports.getProfessorSchedule = exports.findAvailableClassrooms = exports.addLesson = exports.addProfessor = exports.validateLesson = exports.schedule = exports.courses = exports.classrooms = exports.professors = void 0;
exports.demo = demo;
// ======== ДАНІ ========
exports.professors = [];
exports.classrooms = [];
exports.courses = [];
exports.schedule = [];
let nextLessonId = 1;
const DAYS = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
];
const TIMES = [
    "8:30-10:00",
    "10:15-11:45",
    "12:15-13:45",
    "14:00-15:30",
    "15:45-17:15",
];
// ======== ДОПОМІЖНІ ФУНКЦІЇ ========
const findCourseById = (id) => exports.courses.find((c) => c.id === id);
const findProfessorById = (id) => exports.professors.find((p) => p.id === id);
const findClassroomByNumber = (num) => exports.classrooms.find((c) => c.number === num);
const getLessonIndexById = (lessonId) => exports.schedule.findIndex((l) => l.id === lessonId);
const hasProfessorConflict = (lesson) => exports.schedule.some((l) => l.professorId === lesson.professorId &&
    l.dayOfWeek === lesson.dayOfWeek &&
    l.timeSlot === lesson.timeSlot &&
    l.id !== lesson.id);
const hasClassroomConflict = (lesson) => exports.schedule.some((l) => l.classroomNumber === lesson.classroomNumber &&
    l.dayOfWeek === lesson.dayOfWeek &&
    l.timeSlot === lesson.timeSlot &&
    l.id !== lesson.id);
const projectorRequired = (t) => t === "Lab" || t === "Practice";
const validateLesson = (lesson) => {
    const course = findCourseById(lesson.courseId);
    if (!course)
        throw new Error("Course does not exist");
    const prof = findProfessorById(lesson.professorId);
    if (!prof)
        throw new Error("Professor does not exist");
    const room = findClassroomByNumber(lesson.classroomNumber);
    if (!room)
        throw new Error("Classroom does not exist");
    if (hasProfessorConflict(lesson))
        return {
            type: "ProfessorConflict",
            lessonDetails: lesson,
            message: "Професор зайнятий у цей слот",
        };
    if (hasClassroomConflict(lesson))
        return {
            type: "ClassroomConflict",
            lessonDetails: lesson,
            message: "Аудиторія зайнята у цей слот",
        };
    if (lesson.groupSize !== undefined && lesson.groupSize > room.capacity)
        return {
            type: "CapacityConflict",
            lessonDetails: lesson,
            message: "Група більша за місткість аудиторії",
        };
    if (projectorRequired(course.type) && !room.hasProjector)
        return {
            type: "EquipmentConflict",
            lessonDetails: lesson,
            message: "Потрібен проектор",
        };
    return null;
};
exports.validateLesson = validateLesson;
// ======== ДОДАВАННЯ ДАНИХ ========
const addProfessor = (professor) => {
    if (exports.professors.some((p) => p.id === professor.id))
        throw new Error("Professor with this id already exists");
    exports.professors.push(professor);
};
exports.addProfessor = addProfessor;
const addLesson = (input) => {
    const lesson = Object.assign({ id: nextLessonId++ }, input);
    const conflict = (0, exports.validateLesson)(lesson);
    if (conflict)
        return { ok: false, conflict };
    exports.schedule.push(lesson);
    return { ok: true, lesson };
};
exports.addLesson = addLesson;
// ======== ПОШУК І ФІЛЬТРАЦІЯ ========
const findAvailableClassrooms = (timeSlot, dayOfWeek) => {
    const busy = new Set(exports.schedule
        .filter((l) => l.dayOfWeek === dayOfWeek && l.timeSlot === timeSlot)
        .map((l) => l.classroomNumber));
    return exports.classrooms.filter((c) => !busy.has(c.number)).map((c) => c.number);
};
exports.findAvailableClassrooms = findAvailableClassrooms;
const getProfessorSchedule = (professorId) => exports.schedule.filter((l) => l.professorId === professorId);
exports.getProfessorSchedule = getProfessorSchedule;
// ======== АНАЛІТИКА ========
const getClassroomUtilization = (classroomNumber) => {
    const used = exports.schedule.filter((l) => l.classroomNumber === classroomNumber).length;
    const uniquePairs = new Set();
    for (const l of exports.schedule)
        uniquePairs.add(`${l.dayOfWeek}|${l.timeSlot}`);
    const totalPossible = uniquePairs.size > 0 ? uniquePairs.size : DAYS.length * TIMES.length;
    return totalPossible === 0 ? 0 : Math.round((used / totalPossible) * 100);
};
exports.getClassroomUtilization = getClassroomUtilization;
const getMostPopularCourseType = () => {
    const counts = {
        Lecture: 0,
        Seminar: 0,
        Lab: 0,
        Practice: 0,
    };
    for (const l of exports.schedule) {
        const course = findCourseById(l.courseId);
        if (course)
            counts[course.type] += 1;
    }
    let maxType = "Lecture";
    let maxVal = -1;
    Object.keys(counts).forEach((t) => {
        if (counts[t] > maxVal) {
            maxVal = counts[t];
            maxType = t;
        }
    });
    return maxType;
};
exports.getMostPopularCourseType = getMostPopularCourseType;
// ======== МОДИФІКАЦІЇ ========
const reassignClassroom = (lessonId, newClassroomNumber) => {
    const idx = getLessonIndexById(lessonId);
    if (idx === -1)
        return false;
    const cls = findClassroomByNumber(newClassroomNumber);
    if (!cls)
        return false;
    const current = exports.schedule[idx];
    const candidate = Object.assign(Object.assign({}, current), { classroomNumber: newClassroomNumber });
    const course = findCourseById(candidate.courseId);
    if (!course)
        return false;
    if (hasClassroomConflict(candidate))
        return false;
    if (candidate.groupSize !== undefined && candidate.groupSize > cls.capacity)
        return false;
    if (projectorRequired(course.type) && !cls.hasProjector)
        return false;
    exports.schedule[idx] = candidate;
    return true;
};
exports.reassignClassroom = reassignClassroom;
const cancelLesson = (lessonId) => {
    const idx = getLessonIndexById(lessonId);
    if (idx === -1)
        return;
    exports.schedule.splice(idx, 1);
};
exports.cancelLesson = cancelLesson;
// ======== ДЕМО ДАНІ ========
function seed() {
    (0, exports.addProfessor)({ id: 1, name: "Dr. Smith", department: "CS" });
    (0, exports.addProfessor)({ id: 2, name: "Dr. Brown", department: "Math" });
    exports.classrooms.push({ number: "A101", capacity: 40, hasProjector: true }, { number: "B202", capacity: 30, hasProjector: false }, { number: "C303", capacity: 50, hasProjector: true });
    exports.courses.push({ id: 10, name: "Algorithms", type: "Lecture" }, { id: 11, name: "Discrete Math", type: "Seminar" }, { id: 12, name: "Databases Lab", type: "Lab" });
}
// ======== ДЕМО РОБОТИ ========
function demo() {
    seed();
    const r1 = (0, exports.addLesson)({
        courseId: 10,
        professorId: 1,
        classroomNumber: "A101",
        dayOfWeek: "Monday",
        timeSlot: "8:30-10:00",
        groupSize: 35,
    });
    console.log("Add lesson 1:", r1);
    const r2 = (0, exports.addLesson)({
        courseId: 11,
        professorId: 2,
        classroomNumber: "A101",
        dayOfWeek: "Monday",
        timeSlot: "8:30-10:00",
        groupSize: 28,
    });
    console.log("Add lesson 2 (expect conflict):", r2);
    console.log("Available classrooms:", (0, exports.findAvailableClassrooms)("8:30-10:00", "Monday"));
    console.log("Professor 1 schedule:", (0, exports.getProfessorSchedule)(1));
    const r3 = (0, exports.addLesson)({
        courseId: 12,
        professorId: 1,
        classroomNumber: "B202",
        dayOfWeek: "Monday",
        timeSlot: "10:15-11:45",
        groupSize: 20,
    });
    console.log("Add lesson 3 (expect projector conflict):", r3);
    const r4 = (0, exports.addLesson)({
        courseId: 12,
        professorId: 1,
        classroomNumber: "C303",
        dayOfWeek: "Monday",
        timeSlot: "10:15-11:45",
        groupSize: 20,
    });
    console.log("Add lesson 4 (ok):", r4);
    console.log("Most popular course type:", (0, exports.getMostPopularCourseType)());
    console.log("A101 utilization (%):", (0, exports.getClassroomUtilization)("A101"));
    if (r1.ok)
        console.log("Reassign classroom to C303:", (0, exports.reassignClassroom)(r1.lesson.id, "C303"));
    if (r4.ok)
        (0, exports.cancelLesson)(r4.lesson.id);
    console.log("Schedule after cancel:", exports.schedule);
}
// Для Node.js (якщо файл запускається напряму)
if (typeof require !== "undefined" && require.main === module) {
    demo();
}
