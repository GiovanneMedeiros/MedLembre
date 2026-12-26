import { DashboardService } from './dashboard.service';

const medication = {
  id: 'med-1',
  nome: 'Venlift',
  dosagem: '1 comprimido',
  cor: null,
  fotoUrl: null,
  horarios: ['10:00'],
  diasSemana: [0, 1, 2, 3, 4, 5, 6],
  dataInicio: new Date('2026-12-01'),
  dataFim: null,
  estoqueQuantidade: null,
  estoqueAlertaLimiar: null,
};

function serviceWith(taken: string[]) {
  const records = taken.map((dateTime) => ({
    medicationId: medication.id,
    scheduledFor: new Date(dateTime),
  }));
  const prisma = {
    medication: {
      findMany: () => Promise.resolve([medication]),
      count: () => Promise.resolve(1),
    },
    doseRecord: {
      findMany: ({ where }: any) =>
        Promise.resolve(
          records.filter(
            (r) =>
              r.scheduledFor >= where.scheduledFor.gte &&
              (!where.scheduledFor.lt || r.scheduledFor < where.scheduledFor.lt),
          ),
        ),
    },
  };
  const subscriptions = {
    getCapabilities: () => Promise.resolve({ estoqueEnabled: false }),
  };
  return new DashboardService(prisma as any, subscriptions as any);
}

describe('DashboardService.getSummary — próxima dose', () => {
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date('2026-12-26T20:00:00'));
  });
  afterEach(() => jest.useRealTimers());

  const next = async (taken: string[]) =>
    (await serviceWith(taken).getSummary('user-1', '2026-12-26'))
      .proximoMedicamento?.scheduledFor;

  const at = (dateTime: string) => new Date(dateTime).toISOString();

  it('mantém a dose atrasada de hoje no card, em vez da de amanhã', async () => {
    expect(await next([])).toBe(at('2026-12-26T10:00:00'));
  });

  it('mostra a de amanhã quando a de hoje foi tomada', async () => {
    expect(await next(['2026-12-26T10:00:00'])).toBe(at('2026-12-27T10:00:00'));
  });

  it('pula uma dose futura que já foi marcada', async () => {
    expect(
      await next(['2026-12-26T10:00:00', '2026-12-27T10:00:00']),
    ).toBe(at('2026-12-28T10:00:00'));
  });
});
