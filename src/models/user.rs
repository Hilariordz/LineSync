use laravel::auth::{Authenticatable, RememberToken};
use laravel::hash::PasswordHash;
use laravel::model::{BelongsTo, Faker, IntoCreate, create, factory, model};
use laravel::time::Timestamp;

use crate::models::Role;

#[model]
#[derive(Authenticatable)]
pub struct User {
    pub id: u64,
    pub role_id: Option<u64>,
    pub plant_id: Option<u64>,
    pub name: String,
    pub email: String,
    pub is_active: bool,
    pub email_verified_at: Option<Timestamp>,

    #[serde(skip)]
    pub password: PasswordHash,

    #[serde(skip)]
    pub remember_token: Option<RememberToken>,

    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub role: BelongsTo<Option<Role>>,
}

#[factory(User)]
pub struct UserFactory;

impl UserFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<User> {
        create!(User {
            name: fake.name(),
            email: fake.unique().email(),
            email_verified_at: laravel::now(),
            password: "password",
            is_active: true,
        })
    }

    pub fn unverified(self) -> Self {
        self.state(|user, _| user.email_verified_at(None::<Timestamp>))
    }

    pub fn inactive(self) -> Self {
        self.state(|user, _| user.is_active(false))
    }
}