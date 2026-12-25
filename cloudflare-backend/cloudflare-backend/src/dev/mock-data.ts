import {
  AddTransactionRequest,
  AuthenticatedUser,
  ClassificationSettings,
  DeleteTransactionRequest,
  NormalizeRequest,
  ReclassifyRequest,
  Transaction,
} from '../types'
import { ReceiverAliasStore } from '../repositories/receiver-alias-repository'
import { ReceiverClassificationStore } from '../repositories/receiver-classification-repository'
import { getDefaultClassificationSettings, includeClassificationCategory } from '../services/classification-settings'
import { canonicalizeTags, setTransactionTags } from '../services/tags'
import { HttpError } from '../utils/http'
import { normalizeReceiverKey, normalizeReceiverLabel } from '../utils/receiver'

const seedTransactions: Transaction[] = [
  { Amount: '600.00', Receiver: 'MILANO ICE CREAM PRIVATE LIMITED', Date: '2026-04-29 14:52:08', Classification: 'Other' },
  { Amount: '1065.00', Receiver: 'SRINIDHI VEG FOOD CO', Date: '2026-04-29 14:13:36', Classification: 'Other' },
  { Amount: '1108.00', Receiver: 'inform you that Rs. 1108.00 has been debited from your HDFC Bank Credit Card ending 8030 towards SWIGGY', Date: '2026-04-29 05:48:14', Classification: 'Other' },
  { Amount: '40.00', Receiver: 'S MANJULA', Date: '2026-04-29 03:38:12', Classification: 'Personal Transfer' },
  { Amount: '1000.00', Receiver: 'ICCL GROWW AUTOPAY', Date: '2026-04-29 01:26:36', Classification: 'Personal Transfer' },
  { Amount: '306.00', Receiver: 'Blinkit', Date: '2026-04-28 16:42:18', Classification: 'Quick Commerce' },
  { Amount: '295.00', Receiver: 'HMA VENTURES', Date: '2026-04-28 15:00:23', Classification: 'Personal Transfer' },
  { Amount: '2793.42', Receiver: 'inform you that Rs. 2793.42 has been debited from your HDFC Bank Credit Card ending 8030 towards ETERNAL LIMITED', Date: '2026-04-28 05:53:34', Classification: 'Other' },
  { Amount: '246.00', Receiver: 'Blinkit', Date: '2026-04-27 14:48:59', Classification: 'Quick Commerce' },
  { Amount: '25.00', Receiver: 'KA01AR2804', Date: '2026-04-27 11:09:46', Classification: 'Other' },
  { Amount: '20.00', Receiver: 'UBER INDIA SYSTEMS PRIVATE LIMITED', Date: '2026-04-27 10:50:05', Classification: 'Other' },
  { Amount: '99.00', Receiver: 'EATGOOD TECHNOLOGIES PRIVATE LIMITED', Date: '2026-04-27 07:34:00', Classification: 'Other' },
  { Amount: '20.00', Receiver: 'Namma Yatri', Date: '2026-04-27 02:57:47', Classification: 'Personal Transfer' },
  { Amount: '25.00', Receiver: 'BMTC BUS KA57F1288', Date: '2026-04-27 02:46:22', Classification: 'Public Transport' },
  { Amount: '2500.00', Receiver: 'Groww', Date: '2026-04-26 16:53:54', Classification: 'Personal Transfer' },
  { Amount: '55.00', Receiver: 'PRAKASH B R', Date: '2026-04-26 15:51:14', Classification: 'Personal Transfer' },
  { Amount: '420.00', Receiver: 'PRAKASH B R', Date: '2026-04-26 15:24:45', Classification: 'Personal Transfer' },
  { Amount: '240.00', Receiver: 'inform you that Rs. 240.00 has been debited from your HDFC Bank Credit Card ending 8030 towards WWW SWIGGY IN', Date: '2026-04-26 05:09:55', Classification: 'Other' },
  { Amount: '205.00', Receiver: 'inform you that Rs. 205.00 has been debited from your HDFC Bank Credit Card ending 8030 towards WWW SWIGGY IN', Date: '2026-04-26 04:59:40', Classification: 'Other' },
  { Amount: '1490.00', Receiver: 'AMMAS PASTRIES SHANKARMAT', Date: '2026-04-26 04:47:22', Classification: 'Personal Transfer' },
  { Amount: '379.00', Receiver: 'PRAVEEN', Date: '2026-04-26 03:35:47', Classification: 'Personal Transfer' },
  { Amount: '1049.00', Receiver: 'Valve Corporation', Date: '2026-04-25 11:27:39', Classification: 'Personal Transfer' },
  { Amount: '239.00', Receiver: 'Blinkit', Date: '2026-04-25 07:23:48', Classification: 'Quick Commerce' },
  { Amount: '35.00', Receiver: 'BMTC', Date: '2026-04-24 11:18:28', Classification: 'Personal Transfer' },
  { Amount: '20.00', Receiver: 'Namma Yatri', Date: '2026-04-24 10:56:30', Classification: 'Personal Transfer' },
  { Amount: '20.00', Receiver: 'Namma Yatri', Date: '2026-04-24 10:55:44', Classification: 'Personal Transfer' },
  { Amount: '10.00', Receiver: 'HungerBox', Date: '2026-04-24 04:49:26', Classification: 'Office Lunch' },
  { Amount: '20.00', Receiver: 'Namma Yatri', Date: '2026-04-24 02:52:18', Classification: 'Personal Transfer' },
  { Amount: '25.00', Receiver: 'BMTC BUS KA57F0322', Date: '2026-04-24 02:42:19', Classification: 'Public Transport' },
]

let devTransactions = seedTransactions.map(cloneTransaction)
const devClassificationSettings = new Map<string, Omit<ClassificationSettings, 'usesDefault'>>()
const devReceiverClassifications = new Map<string, Map<string, { receiver: string; classification: string }>>()

function cloneTransaction(transaction: Transaction): Transaction {
  return {
    ...transaction,
    Payers: transaction.Payers?.map((payer) => ({ ...payer })),
    ...(transaction.Tags ? { Tags: [...transaction.Tags] } : {}),
  }
}

function cloneTransactions(transactions: Transaction[]): Transaction[] {
  return transactions.map(cloneTransaction)
}

function getDevReceiverMemory(clerkUserId: string): Map<string, { receiver: string; classification: string }> {
  let memory = devReceiverClassifications.get(clerkUserId)
  if (!memory) {
    memory = new Map()
    devReceiverClassifications.set(clerkUserId, memory)
  }
  return memory
}

function upsertDevReceiverClassification(clerkUserId: string, receiver: string, classification: string): void {
  const receiverLabel = normalizeReceiverLabel(receiver)
  const receiverKey = normalizeReceiverKey(receiverLabel)
  if (!receiverKey || !receiverLabel || !classification.trim()) {
    return
  }

  getDevReceiverMemory(clerkUserId).set(receiverKey, {
    receiver: receiverLabel,
    classification: classification.trim(),
  })
}

export const devReceiverClassificationStore: ReceiverClassificationStore = {
  async findByReceiver(clerkUserId: string, receiver: string) {
    const receiverKey = normalizeReceiverKey(receiver)
    if (!receiverKey) {
      return null
    }

    return getDevReceiverMemory(clerkUserId).get(receiverKey) ?? null
  },

  async upsert(clerkUserId: string, receiver: string, classification: string) {
    upsertDevReceiverClassification(clerkUserId, receiver, classification)
  },
}

const devReceiverAliases = new Map<string, Map<string, string>>()

function getDevReceiverAliases(clerkUserId: string): Map<string, string> {
  let aliases = devReceiverAliases.get(clerkUserId)
  if (!aliases) {
    aliases = new Map()
    devReceiverAliases.set(clerkUserId, aliases)
  }
  return aliases
}

export const devReceiverAliasStore: ReceiverAliasStore = {
  async findDisplayName(clerkUserId: string, receiver: string) {
    return getDevReceiverAliases(clerkUserId).get(normalizeReceiverKey(receiver)) ?? null
  },

  async upsert(clerkUserId: string, receivers: string[], displayName: string) {
    const aliases = getDevReceiverAliases(clerkUserId)
    const display = normalizeReceiverLabel(displayName)
    const displayKey = normalizeReceiverKey(display)
    for (const receiver of receivers) {
      const label = normalizeReceiverLabel(receiver)
      const key = normalizeReceiverKey(label)
      if (!key || key === displayKey) {
        continue
      }
      aliases.set(key, display)
      for (const [aliasKey, aliasDisplay] of aliases) {
        if (aliasDisplay === label) {
          aliases.set(aliasKey, display)
        }
      }
    }
    aliases.delete(displayKey)
  },
}

export function getDevTransactions(): Transaction[] {
  return cloneTransactions(devTransactions)
}

/** Runs a mutation against the in-memory dataset, mirroring TransactionRepository.mutateTransactions. */
export function mutateDevTransactions<T>(mutate: (transactions: Transaction[]) => T): T {
  return mutate(devTransactions)
}

export function getDevClassificationSettings(user: AuthenticatedUser): ClassificationSettings {
  const settings = devClassificationSettings.get(user.clerkUserId)
  if (!settings) {
    return getDefaultClassificationSettings()
  }

  return {
    categories: [...settings.categories],
    rulesText: settings.rulesText,
    usesDefault: false,
    updatedAt: settings.updatedAt,
  }
}

export function upsertDevClassificationSettings(
  user: AuthenticatedUser,
  payload: {
    categories: string[]
    rulesText: string
  }
): ClassificationSettings {
  const updatedAt = new Date().toISOString()
  const settings = {
    categories: [...payload.categories],
    rulesText: payload.rulesText,
    updatedAt,
  }

  devClassificationSettings.set(user.clerkUserId, settings)

  return {
    ...settings,
    usesDefault: false,
  }
}

export function ensureDevClassificationCategory(user: AuthenticatedUser, classification: string): string {
  const settings = getDevClassificationSettings(user)
  const result = includeClassificationCategory(settings.categories, classification)
  if (result.categories) {
    upsertDevClassificationSettings(user, { categories: result.categories, rulesText: settings.rulesText })
  }
  return result.classification
}

export function addDevTransaction(
  user: AuthenticatedUser,
  payload: AddTransactionRequest,
  tags: string[] = []
): Transaction {
  const exists = devTransactions.some((entry) => entry.Date === payload.Date && entry.Amount === payload.Amount)
  if (exists) {
    throw new HttpError(400, 'A transaction with this date and amount already exists.')
  }

  const transaction: Transaction = {
    Amount: payload.Amount.replace(/,/g, ''),
    Classification: payload.Classification,
    Receiver: normalizeReceiverLabel(payload.Receiver),
    Date: payload.Date,
  }
  setTransactionTags(transaction, canonicalizeTags(devTransactions, tags))

  devTransactions.push(transaction)
  upsertDevReceiverClassification(user.clerkUserId, transaction.Receiver, transaction.Classification)
  return cloneTransaction(transaction)
}

export function reclassifyDevTransaction(user: AuthenticatedUser, payload: ReclassifyRequest): {
  transactions: Transaction[]
  updatedTransaction: Transaction
} {
  const match = devTransactions.find((entry) => entry.Date === payload.original.Date)
  if (!match) {
    throw new HttpError(404, 'Transaction not found.')
  }

  match.Classification = payload.newClassification
  upsertDevReceiverClassification(user.clerkUserId, match.Receiver, match.Classification)

  return {
    transactions: cloneTransactions(devTransactions),
    updatedTransaction: cloneTransaction(match),
  }
}

export function deleteDevTransaction(payload: DeleteTransactionRequest): {
  transactions: Transaction[]
  deletedTransaction: Transaction
} {
  const index = devTransactions.findIndex(
    (entry) => entry.Date === payload.original.Date && entry.Amount === payload.original.Amount
  )
  if (index === -1) {
    throw new HttpError(404, 'Transaction not found.')
  }

  const [deleted] = devTransactions.splice(index, 1)

  return {
    transactions: cloneTransactions(devTransactions),
    deletedTransaction: cloneTransaction(deleted),
  }
}

export function normalizeDevTransaction(payload: NormalizeRequest): {
  transactions: Transaction[]
  updatedTransaction: Transaction
} {
  const transaction = devTransactions.find((entry) => entry.Date === payload.original.Date)
  if (!transaction) {
    throw new HttpError(404, 'Transaction not found.')
  }

  const validPayers = (payload.payers ?? []).filter((payer) => payer.name.trim() && payer.amount.trim())
  const paidToMeTotal = validPayers.reduce((sum, payer) => sum + (parseFloat(payer.amount.replace(/,/g, '')) || 0), 0)

  if (paidToMeTotal > 0) {
    const originalAmount =
      parseFloat(
        (
          transaction.OriginalAmount ??
          payload.original.OriginalAmount ??
          String((parseFloat(transaction.Amount) || 0) + (parseFloat(transaction.PaidToMe ?? '0') || 0))
        ).replace(/,/g, '')
      ) || 0

    transaction.OriginalAmount = String(originalAmount)
    transaction.PaidToMe = String(paidToMeTotal)
    transaction.Payers = validPayers

    const netAmount = originalAmount - paidToMeTotal
    transaction.Amount = Number.isInteger(netAmount)
      ? `${netAmount}`
      : netAmount.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')
  } else {
    transaction.PaidToMe = undefined
    transaction.Payers = undefined

    if (transaction.OriginalAmount) {
      transaction.Amount = transaction.OriginalAmount
    }

    transaction.OriginalAmount = undefined
  }

  return {
    transactions: cloneTransactions(devTransactions),
    updatedTransaction: cloneTransaction(transaction),
  }
}

export function getDevTokenStatus(user: AuthenticatedUser) {
  const now = new Date()
  const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString()

  return {
    user_id: user.clerkUserId,
    authenticated: true,
    role: 'admin' as const,
    auth_timestamp: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    expires_at: expiresAt,
    hours_remaining: 720,
    needs_reauth: false,
    message: 'Local dev mock mode is active.',
    google_email: user.email,
    auth_status: 'active' as const,
    watch_expires_at: expiresAt,
    last_sync_at: now.toISOString(),
    reauth_reason: null,
  }
}
