import type { PayloadRequest } from 'payload'

export const getFoldersHandler = async (req: PayloadRequest): Promise<Response> => {
  if (!req.user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const folders = await req.payload.find({
      collection: 'payload-folders',
      limit: 300,
      sort: 'name',
      depth: 0,
      req,
    })

    return Response.json({
      success: true,
      docs: folders.docs || [],
    })
  } catch (err: any) {
    req.payload.logger.error(`[Get Folders Error]: ${err.message}`)
    return Response.json({ success: false, docs: [], error: err.message }, { status: 500 })
  }
}

export const createFolderHandler = async (req: PayloadRequest): Promise<Response> => {
  if (!req.user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: any
  try {
    body = req.json ? await req.json() : null
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const { name, parentFolderId } = body || {}

  if (!name || typeof name !== 'string' || !name.trim()) {
    return Response.json({ error: 'اسم المجلد مطلوب' }, { status: 400 })
  }

  try {
    const folder = await req.payload.create({
      collection: 'payload-folders',
      data: {
        name: name.trim(),
        folder: parentFolderId ? Number(parentFolderId) : null,
      },
      req,
    })

    return Response.json({ success: true, doc: folder })
  } catch (err: any) {
    req.payload.logger.error(`[Create Folder Error]: ${err.message}`)
    return Response.json({ error: err.message || 'فشل إنشاء المجلد' }, { status: 500 })
  }
}

export const bulkDeleteMediaHandler = async (req: PayloadRequest): Promise<Response> => {
  if (!req.user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const role = (req.user as { role?: string | null })?.role
  if (role !== 'admin' && role !== 'editor') {
    return Response.json({ error: 'Insufficient permissions to delete media files' }, { status: 403 })
  }

  let body: any
  try {
    body = req.json ? await req.json() : null
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const { ids } = body || {}

  if (!Array.isArray(ids) || ids.length === 0) {
    return Response.json({ error: 'لم يتم تحديد أي ملفات للحذف' }, { status: 400 })
  }

  try {
    const validIds = ids.map((id) => (typeof id === 'string' && !isNaN(Number(id)) ? Number(id) : id))
    const result = await req.payload.delete({
      collection: 'media',
      where: {
        id: {
          in: validIds,
        },
      },
      req,
    })

    return Response.json({
      success: true,
      deletedCount: result.docs?.length ?? validIds.length,
    })
  } catch (err: any) {
    req.payload.logger.error(`[Bulk Delete Media Error]: ${err.message}`)
    return Response.json({ error: err.message || 'فشل حذف الملفات المحددة' }, { status: 500 })
  }
}

export const bulkMoveMediaFolderHandler = async (req: PayloadRequest): Promise<Response> => {
  if (!req.user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: any
  try {
    body = req.json ? await req.json() : null
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const { ids, folderId } = body || {}

  if (!Array.isArray(ids) || ids.length === 0) {
    return Response.json({ error: 'لم يتم تحديد أي ملفات لنقلها' }, { status: 400 })
  }

  try {
    const validIds = ids.map((id) => (typeof id === 'string' && !isNaN(Number(id)) ? Number(id) : id))
    const targetFolder =
      folderId != null && folderId !== '' && folderId !== 'none' && folderId !== 'all'
        ? Number(folderId)
        : null

    const result = await req.payload.update({
      collection: 'media',
      where: {
        id: {
          in: validIds,
        },
      },
      data: {
        folder: targetFolder,
      },
      req,
    })

    return Response.json({
      success: true,
      updatedCount: result.docs?.length ?? validIds.length,
    })
  } catch (err: any) {
    req.payload.logger.error(`[Bulk Move Media Error]: ${err.message}`)
    return Response.json({ error: err.message || 'فشل نقل الملفات للمجلد' }, { status: 500 })
  }
}

