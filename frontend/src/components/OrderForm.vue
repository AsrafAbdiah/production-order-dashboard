<script setup>
import { nextTick, reactive, ref, useTemplateRef } from 'vue';
import { useOrdersStore } from '../stores/orders';
import { localToday } from '../utils/format';
import FormField from './FormField.vue';

const emit = defineEmits(['created', 'cancel']);
const ordersStore = useOrdersStore();

const order = reactive({ productName: '', quantity: '', dueDate: '' });
const fieldErrors = ref({});
const formError = ref('');
const isSubmitting = ref(false);
const form = useTemplateRef('form');

// The browser catches simple mistakes. The API makes the final decision,
// and its messages appear beside the matching field.
async function submit() {
  if (isSubmitting.value) return;
  isSubmitting.value = true;
  fieldErrors.value = {};
  formError.value = '';
  try {
    emit('created', await ordersStore.create({ ...order }));
  } catch (error) {
    fieldErrors.value = error.fieldErrors ?? {};
    await showProblem(error.message);
  } finally {
    isSubmitting.value = false;
  }
}

/** Goes to the first field with a problem. Other failures get a message at the top. */
async function showProblem(message) {
  await nextTick();
  // The form is gone if the session ended and the login page took over.
  const invalidField = form.value?.querySelector('[aria-invalid="true"]');
  if (invalidField) invalidField.focus();
  else formError.value = message;
}
</script>

<template>
  <form ref="form" @submit.prevent="submit">
    <p v-if="formError" class="alert" role="alert">{{ formError }}</p>
    <FormField
      v-model="order.productName"
      label="Product name"
      name="productName"
      maxlength="120"
      autocomplete="off"
      required
      :error="fieldErrors.productName"
    />
    <FormField
      v-model.number="order.quantity"
      label="Quantity"
      name="quantity"
      type="number"
      inputmode="numeric"
      min="1"
      max="1000000"
      step="1"
      required
      :error="fieldErrors.quantity"
    />
    <FormField
      v-model="order.dueDate"
      label="Due date"
      name="dueDate"
      type="date"
      :min="localToday()"
      required
      :error="fieldErrors.dueDate"
    />
    <div class="actions">
      <button class="button" type="button" @click="$emit('cancel')">Cancel</button>
      <button class="button button--primary" type="submit" :aria-disabled="isSubmitting">
        {{ isSubmitting ? 'Creating…' : 'Create order' }}
      </button>
    </div>
  </form>
</template>

<style scoped>
form {
  display: grid;
  gap: 1rem;
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  margin-top: 0.5rem;
}
</style>
