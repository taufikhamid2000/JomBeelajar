import type { Dict } from './en';
import { about } from './ms/about';
import { apiDocs } from './ms/apiDocs';
import { app } from './ms/app';
import { author } from './ms/author';
import { core } from './ms/core';
import { errors } from './ms/errors';
import { explore } from './ms/explore';
import { learn } from './ms/learn';
import { profile } from './ms/profile';
import { quiz } from './ms/quiz';
import { ranks } from './ms/ranks';
import { rewards } from './ms/rewards';
import { settings } from './ms/settings';

export const ms: Dict = { ...core, about, apiDocs, app, author, errors, explore, learn, profile, quiz, ranks, rewards, settings };
