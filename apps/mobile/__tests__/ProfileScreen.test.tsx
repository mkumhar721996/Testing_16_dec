import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import type { PatientsClient, Patient } from '../src/api/patientsApi';
import ProfileScreen from '../src/screens/ProfileScreen';

const priya: Patient = {
  id: 'p-1',
  firstName: 'Priya',
  lastName: 'Raman',
  dateOfBirth: '1986-03-14',
  sex: 'Female',
  language: 'English',
  phone: '07700 900123',
  email: 'priya.raman@example.com',
  address: '12 Alder Court, Leeds LS6 2QB',
  emergencyContact: 'Arjun Raman, 07700 900588',
  version: 1,
};

type Renderer = ReactTestRenderer.ReactTestRenderer;

const text = (r: Renderer) => JSON.stringify(r.toJSON());
const press = async (r: Renderer, testID: string) => {
  await ReactTestRenderer.act(async () => {
    r.root.findAllByProps({ testID })[0].props.onPress();
  });
};

async function render(client: PatientsClient): Promise<Renderer> {
  let renderer!: Renderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(<ProfileScreen client={client} />);
  });
  return renderer;
}

// The first render pays the cold react-native transform/module-load cost, which can exceed
// Jest's 5s default on a cold cache (the test itself runs in well under a second warm).
jest.setTimeout(30000);

describe('ProfileScreen', () => {
  it('shows the patient their details', async () => {
    const renderer = await render({ getMe: async () => priya, updateMe: jest.fn() });
    expect(text(renderer)).toContain('My profile');
    expect(text(renderer)).toContain('Priya Raman');
    expect(text(renderer)).toContain('07700 900123');
  });

  it('shows a saved phone number on the mobile app', async () => {
    const updateMe = jest.fn().mockResolvedValue({ ...priya, phone: '07700 900999', version: 2 });
    const renderer = await render({ getMe: async () => priya, updateMe });

    await press(renderer, 'edit-details');
    await ReactTestRenderer.act(async () => {
      renderer.root.findAllByProps({ testID: 'input-phone' })[0].props.onChangeText('07700 900999');
    });
    await press(renderer, 'save-changes');

    expect(updateMe).toHaveBeenCalledWith(1, { phone: '07700 900999' });
    expect(text(renderer)).toContain('07700 900999');
    expect(text(renderer)).toContain('Phone number saved.');
  });

  it('shows an error with a retry when the profile cannot load', async () => {
    const getMe = jest.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(priya);
    const renderer = await render({ getMe, updateMe: jest.fn() });
    expect(text(renderer)).toContain("We couldn't load your profile.");
    await press(renderer, 'retry');
    expect(text(renderer)).toContain('07700 900123');
  });
});
