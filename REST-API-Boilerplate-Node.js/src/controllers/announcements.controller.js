import prisma from "../../prisma/client.js";

const PER_PAGE = 10;

// GET /announcements
export const getAnnouncements = async (req, res) => {
  const { search, sort, page } = req.query;
  const currentPage = Number(page) || 1;

  // Будуємо where-об'єкт — додаємо пошук лише якщо параметр присутній і не порожній
  const where = {};
  if (search && search.trim() !== "") {
    where.title = { contains: search };
  }

  // Сортування: за замовчуванням найновіші (desc), oldest — за зростанням (asc)
  const orderBy = { createdAt: sort === "oldest" ? "asc" : "desc" };

  const skip = (currentPage - 1) * PER_PAGE;

  // Паралельно виконуємо підрахунок і вибірку
  const [total, data] = await Promise.all([
    prisma.announcement.count({ where }),
    prisma.announcement.findMany({
      where,
      orderBy,
      skip,
      take: PER_PAGE,
    }),
  ]);

  const totalPages = Math.ceil(total / PER_PAGE);

  res.json({
    data,
    pagination: {
      total,
      page: currentPage,
      totalPages,
      perPage: PER_PAGE,
    },
  });
};

// GET /announcements/:id
export const getAnnouncementById = async (req, res) => {
  const id = Number(req.params.id);
  // findUniqueOrThrow кидає P2025, якщо не знайдено — error handler поверне 404
  const announcement = await prisma.announcement.findUniqueOrThrow({
    where: { id },
  });
  res.json(announcement);
};

// POST /announcements
export const createAnnouncement = async (req, res) => {
  const announcement = await prisma.announcement.create({
    data: {
      ...req.body,
      userId: req.user.id,
    },
  });
  res.status(201).json(announcement);
};

// PATCH /announcements/:id
export const updateAnnouncement = async (req, res) => {
  const id = Number(req.params.id);
  const existing = await prisma.announcement.findUnique({
    where: { id },
  });
  if (!existing) {
    return res.status(404).json({ error: "Resource not found" });
  }
  if (existing.userId !== req.user.id) {
    return res.status(403).json({ error: "Access denied" });
  }
  const announcement = await prisma.announcement.update({
    where: { id },
    data: req.body,
  });
  res.json(announcement);
};

// DELETE /announcements/:id
export const deleteAnnouncement = async (req, res) => {
  const id = Number(req.params.id);
  const existing = await prisma.announcement.findUnique({
    where: { id },
  });
  if (!existing) {
    return res.status(404).json({ error: "Resource not found" });
  }
  if (existing.userId !== req.user.id) {
    return res.status(403).json({ error: "Access denied" });
  }
  await prisma.announcement.delete({ where: { id } });
  res.status(204).end();
};
