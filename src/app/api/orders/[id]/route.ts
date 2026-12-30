import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdminSession, requireAuthenticatedSession, requireRoleSession } from '@/lib/auth';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const order = await prisma.order.findUnique({
      where: { id: params.id },
      include: {
        patient: true,
        referralDoctor: true,
        orderTests: {
          include: {
            testDefinition: true,
            category: {
              include: {
                tests: {
                  include: {
                    referenceRanges: true,
                  },
                },
              },
            },
          },
        },
        testResults: {
          include: {
            testDefinition: true,
          },
        },
        cultureResults: true,
        microscopyImages: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    return NextResponse.json(order);
  } catch (error) {
    console.error('GET /api/orders/[id] error:', error);
    return NextResponse.json({ error: 'Failed to load order' }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const auth = await requireAuthenticatedSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const body = await request.json();
    const {
      categoryIds,
      addCategoryIds,
      removeOrderTestIds,
      addItems,
      priority,
      notes,
      status,
    } = body;

    const isClinicalRole =
      auth.session.role === 'admin' ||
      auth.session.role === 'doctor' ||
      auth.session.role === 'technician';

    const wantsClinicalStatus =
      typeof status === 'string' && (status === 'verified' || status === 'completed');
    const wantsDestructiveRemoval =
      (Array.isArray(removeOrderTestIds) && removeOrderTestIds.length > 0) ||
      Array.isArray(categoryIds);

    if ((wantsClinicalStatus || wantsDestructiveRemoval) && !isClinicalRole) {
      const roleCheck = await requireRoleSession(['doctor', 'technician']);
      if (roleCheck.errorResponse) return roleCheck.errorResponse;
    }

    if (Array.isArray(addItems)) {
      for (const it of addItems) {
        if (it?.price !== undefined && it?.price !== null && it?.price !== '') {
          const parsedPrice = Number(it.price);
          if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
            return NextResponse.json(
              { error: 'Invalid item price — price must be a non-negative number' },
              { status: 400 }
            );
          }
          it.price = parsedPrice;
        }
      }
    }

    const existingOrder = await prisma.order.findUnique({
      where: { id: params.id },
      include: {
        orderTests: {
          include: {
            testDefinition: true,
            category: true,
          },
        },
        testResults: true,
      },
    });

    if (!existingOrder) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    // 1. Handle explicit removal of OrderTest items
    if (Array.isArray(removeOrderTestIds) && removeOrderTestIds.length > 0) {
      for (const otId of removeOrderTestIds) {
        const targetOt = existingOrder.orderTests.find((ot) => ot.id === otId);
        if (targetOt) {
          // Remove associated test results
          if (targetOt.testDefinitionId) {
            await prisma.testResult.deleteMany({
              where: {
                orderId: params.id,
                testDefinitionId: targetOt.testDefinitionId,
              },
            });
          } else {
            // Whole category profile: remove results belonging to tests in this category
            const cat = await prisma.testCategory.findUnique({
              where: { id: targetOt.categoryId },
              include: { tests: true },
            });
            const catTestIds = cat?.tests.map((t) => t.id) || [];
            if (catTestIds.length > 0) {
              await prisma.testResult.deleteMany({
                where: {
                  orderId: params.id,
                  testDefinitionId: { in: catTestIds },
                },
              });
            }
          }

          // Delete the OrderTest record
          await prisma.orderTest.delete({
            where: { id: otId },
          });
        }
      }
    }

    // 2. Handle adding discrete items ({ categoryId, testDefinitionId, testParameterIds, price })
    if (Array.isArray(addItems) && addItems.length > 0) {
      for (const it of addItems) {
        if (Array.isArray(it.testParameterIds) && it.testParameterIds.length > 0) {
          const wholeCatExists = await prisma.orderTest.findFirst({
            where: {
              orderId: params.id,
              categoryId: it.categoryId,
              testDefinitionId: null,
            },
          });
          if (!wholeCatExists) {
            for (const paramId of it.testParameterIds) {
              const exists = await prisma.orderTest.findFirst({
                where: {
                  orderId: params.id,
                  categoryId: it.categoryId,
                  testDefinitionId: paramId,
                },
              });
              if (!exists) {
                await prisma.orderTest.create({
                  data: {
                    orderId: params.id,
                    categoryId: it.categoryId,
                    testDefinitionId: paramId,
                    status: 'pending',
                    price: it.price ? it.price / it.testParameterIds.length : 0,
                  },
                });
              }
            }
          }
        } else if (it.testDefinitionId) {
          const wholeCatExists = await prisma.orderTest.findFirst({
            where: {
              orderId: params.id,
              categoryId: it.categoryId,
              testDefinitionId: null,
            },
          });
          const exists = await prisma.orderTest.findFirst({
            where: {
              orderId: params.id,
              categoryId: it.categoryId,
              testDefinitionId: it.testDefinitionId,
            },
          });
          if (!wholeCatExists && !exists) {
            await prisma.orderTest.create({
              data: {
                orderId: params.id,
                categoryId: it.categoryId,
                testDefinitionId: it.testDefinitionId,
                status: 'pending',
                price: it.price || 0,
              },
            });
          }
        } else {
          // Whole category profile: remove any partial discrete tests for this category and ensure single whole-category row
          const exists = await prisma.orderTest.findFirst({
            where: {
              orderId: params.id,
              categoryId: it.categoryId,
              testDefinitionId: null,
            },
          });
          if (!exists) {
            await prisma.orderTest.deleteMany({
              where: {
                orderId: params.id,
                categoryId: it.categoryId,
                NOT: { testDefinitionId: null },
              },
            });
            await prisma.orderTest.create({
              data: {
                orderId: params.id,
                categoryId: it.categoryId,
                testDefinitionId: null,
                status: 'pending',
                price: it.price || 0,
              },
            });
          }
        }
      }
    }

    // 3. Handle adding category IDs (fallback)
    if (Array.isArray(addCategoryIds) && addCategoryIds.length > 0) {
      const currentCatIds = (
        await prisma.orderTest.findMany({
          where: { orderId: params.id },
          select: { categoryId: true },
        })
      ).map((ot) => ot.categoryId);

      const toAdd = addCategoryIds.filter((id) => !currentCatIds.includes(id));
      for (const catId of toAdd) {
        await prisma.orderTest.create({
          data: {
            orderId: params.id,
            categoryId: catId,
            status: 'pending',
          },
        });
      }
    }

    // 4. Handle full sync if categoryIds is provided
    if (Array.isArray(categoryIds)) {
      const currentOrderTests = await prisma.orderTest.findMany({
        where: { orderId: params.id },
      });
      const currentCatIds = currentOrderTests.map((ot) => ot.categoryId);

      const toAdd = categoryIds.filter((id) => !currentCatIds.includes(id));
      for (const catId of toAdd) {
        await prisma.orderTest.create({
          data: {
            orderId: params.id,
            categoryId: catId,
            status: 'pending',
          },
        });
      }

      const toRemove = currentCatIds.filter((id) => !categoryIds.includes(id));
      for (const catId of toRemove) {
        await prisma.testResult.deleteMany({
          where: {
            orderId: params.id,
            orderTest: { categoryId: catId },
          },
        });
        await prisma.orderTest.deleteMany({
          where: {
            orderId: params.id,
            categoryId: catId,
          },
        });
      }
    }

    // Recalculate remaining order tests
    const remainingOrderTests = await prisma.orderTest.findMany({
      where: { orderId: params.id },
      include: {
        category: {
          include: { tests: true },
        },
        testDefinition: true,
      },
    });

    let totalAmount = 0;
    remainingOrderTests.forEach((ot) => {
      if (ot.price && ot.price > 0) {
        totalAmount += ot.price;
      } else if (ot.testDefinition?.price) {
        totalAmount += ot.testDefinition.price;
      } else if (ot.category?.tests) {
        totalAmount += ot.category.tests.reduce((s, t) => s + (t.price || 0), 0) || 50;
      } else {
        totalAmount += 50;
      }
    });

    const updateData: any = {
      totalAmount,
    };
    if (Array.isArray(addItems) && addItems.length > 0 && existingOrder.status === 'completed') {
      updateData.status = 'in_progress';
      updateData.completedAt = null;
    }
    if (priority) updateData.priority = priority;
    if (notes !== undefined) updateData.notes = notes;
    if (status && ['registered', 'in_progress', 'completed', 'verified', 'delivered', 'cancelled'].includes(status)) {
      updateData.status = status;
      if (status === 'completed' && !existingOrder.completedAt) {
        updateData.completedAt = new Date();
      }
    }

    const updated = await prisma.order.update({
      where: { id: params.id },
      data: updateData,
      include: {
        referralDoctor: true,
        orderTests: {
          include: {
            testDefinition: true,
            category: {
              include: {
                tests: {
                  include: {
                    referenceRanges: true,
                  },
                },
              },
            },
          },
        },
        patient: true,
        testResults: true,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('PATCH /api/orders/[id] error:', error);
    return NextResponse.json({ error: 'Failed to update order' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  const auth = await requireAdminSession();
  if (auth.errorResponse) return auth.errorResponse;
  try {
    const existing = await prisma.order.findUnique({
      where: { id: params.id },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    // Explicitly delete cascade relations
    await prisma.testResult.deleteMany({ where: { orderId: params.id } });
    await prisma.orderTest.deleteMany({ where: { orderId: params.id } });
    await prisma.cultureResult.deleteMany({ where: { orderId: params.id } });
    await prisma.invoice.deleteMany({ where: { orderId: params.id } });
    await prisma.order.delete({ where: { id: params.id } });

    return NextResponse.json({
      success: true,
      deletedId: params.id,
      orderNumber: existing.orderNumber,
    });
  } catch (error) {
    console.error('DELETE /api/orders/[id] error:', error);
    return NextResponse.json({ error: 'Failed to delete order' }, { status: 500 });
  }
}
